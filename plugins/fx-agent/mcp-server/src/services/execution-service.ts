import { erc20Allowance } from "../adapters/base-rpc.js";
import {
  formatBankrError,
  isBankrReady,
  normalizeBankrTransaction,
  submitBankrTransaction,
} from "../adapters/bankr-adapter.js";
import { buildPlannerPreview } from "../adapters/planner-adapter.js";
import { isLiveWallet, toErrorMessage } from "../adapters/shared.js";
import {
  getExecutionPlan,
  saveExecutionPlan,
  type ExecutionPlan,
  type ExecutionResult,
  type ExecutionStep,
  type RecommendationAction,
} from "../storage/memory-store.js";
import { getBestNextAction } from "./recommendation-service.js";

type FxSavePreviewPayload = {
  approvalResponse?: {
    result?: {
      amount?: string;
      spender?: string;
      token?: string;
      tx?: {
        to?: string;
        value?: string;
        data?: string;
        gas?: string;
      };
    };
  };
  bundleResponse?: {
    result?: {
      tx?: {
        to?: string;
        value?: string;
        data?: string;
        gas?: string;
      };
    };
  };
};

function resolveAction(instruction: string, recommendationAction: RecommendationAction) {
  const normalized = instruction.toLowerCase();

  if (normalized.includes("hold") || normalized.includes("do nothing")) {
    return "hold_current_allocation";
  }

  if (
    normalized.includes("reduce leverage") ||
    normalized.includes("de-risk") ||
    normalized.includes("trim btc")
  ) {
    return "reduce_leverage_risk";
  }

  if (normalized.includes("rotate yield") || normalized.includes("move yield")) {
    return "rotate_yield_exposure";
  }

  if (
    normalized.includes("idle fxusd") ||
    normalized.includes("put") ||
    normalized.includes("deploy")
  ) {
    return "deploy_idle_fxusd";
  }

  return recommendationAction;
}

function pickCandidateByInstruction(input: {
  instruction: string;
  recommendationId?: string;
  candidates: Awaited<ReturnType<typeof getBestNextAction>>["candidates"];
  fallback?: Awaited<ReturnType<typeof getBestNextAction>>["recommendation"] | null;
  parsedAction: RecommendationAction;
}) {
  if (input.recommendationId) {
    const byId = input.candidates.find((candidate) => candidate.id === input.recommendationId);
    if (byId) {
      return byId;
    }
  }

  const normalized = input.instruction.toLowerCase();
  const routeHints: Array<(candidate: (typeof input.candidates)[number]) => boolean> = [];

  if (normalized.includes("fxsave")) {
    routeHints.push(
      (candidate) =>
        candidate.planner === "fxsave" ||
        candidate.protocolTags.some((tag) => tag.toLowerCase().includes("fxsave")) ||
        candidate.title.toLowerCase().includes("fxsave"),
    );
  }

  if (normalized.includes("morpho")) {
    routeHints.push(
      (candidate) =>
        candidate.planner === "morpho" ||
        candidate.protocolTags.some((tag) => tag.toLowerCase().includes("morpho")) ||
        candidate.title.toLowerCase().includes("morpho"),
    );
  }

  if (normalized.includes("hydrex")) {
    routeHints.push(
      (candidate) =>
        candidate.planner === "hydrex" ||
        candidate.protocolTags.some((tag) => tag.toLowerCase().includes("hydrex")) ||
        candidate.title.toLowerCase().includes("hydrex"),
    );
  }

  for (const hint of routeHints) {
    const match = input.candidates.find(
      (candidate) => candidate.action === input.parsedAction && hint(candidate),
    );
    if (match) {
      return match;
    }
  }

  return (
    input.candidates.find((candidate) => candidate.action === input.parsedAction) ??
    input.fallback ??
    null
  );
}

function buildGenericPlanDetails(action: RecommendationAction): Pick<
  ExecutionPlan,
  | "title"
  | "approvals"
  | "transactions"
  | "preflightChecks"
  | "previewPath"
  | "previewSummary"
> {
  switch (action) {
    case "deploy_idle_fxusd":
      return {
        title: "Deploy idle fxUSD to the recommended yield route",
        approvals: ["Check fxUSD allowance for the chosen route"],
        transactions: [
          "Approve fxUSD if allowance is below the route requirement",
          "Submit the deposit transaction",
        ],
        preflightChecks: [
          "Confirm idle fxUSD balance",
          "Confirm route is still the top-ranked recommendation",
          "Check expected carry and liquidity profile",
        ],
        previewPath: [
          "Review why this route won",
          "Preview the allowance check",
          "Preview the deposit transaction",
        ],
        previewSummary:
          "Move idle fxUSD into the highest-confidence yield route without changing leverage exposure.",
      };
    case "rotate_yield_exposure":
      return {
        title: "Rotate from the current yield route into the recommended route",
        approvals: ["Check target route allowance for fxUSD"],
        transactions: [
          "Withdraw from the current route",
          "Approve the target route if needed",
          "Deposit into the target route",
        ],
        preflightChecks: [
          "Confirm exit liquidity from the current route",
          "Confirm yield spread still justifies the rotation",
        ],
        previewPath: [
          "Preview the exit path",
          "Preview the new route entry",
          "Review net impact on carry and liquidity",
        ],
        previewSummary:
          "Rotate yield exposure only if the upgraded route still clears the switching cost.",
      };
    case "reduce_leverage_risk":
      return {
        title: "Reduce leverage risk on the highlighted position",
        approvals: [],
        transactions: [
          "Preview the deleveraging trade",
          "Preview the resulting risk state",
        ],
        preflightChecks: [
          "Confirm current leverage position size",
          "Confirm realized PnL impact of trimming risk",
        ],
        previewPath: [
          "Review the leverage position",
          "Preview the deleveraging step",
          "Review the new risk state",
        ],
        previewSummary:
          "Trim leverage exposure to widen the risk buffer before adding fresh risk elsewhere.",
      };
    case "hold_current_allocation":
    default:
      return {
        title: "Hold current allocation",
        approvals: [],
        transactions: [],
        preflightChecks: ["Re-check the recommendation on the next portfolio refresh"],
        previewPath: [
          "Review the current recommendation set",
          "Set a watch condition",
          "Take no transaction action",
        ],
        previewSummary:
          "No transaction is recommended right now. The plan is to monitor, not churn.",
      };
  }
}

async function buildFxSaveExecutionSupport(
  wallet: string,
  previewPayload: unknown,
): Promise<{
  executionReadiness: ExecutionPlan["executionReadiness"];
  executionPath?: ExecutionPlan["executionPath"];
  executionSteps: ExecutionStep[];
  approvals: string[];
  transactions: string[];
  message: string;
}> {
  const preview = previewPayload as FxSavePreviewPayload;
  const approvalResult = preview.approvalResponse?.result;
  const bundleTx = preview.bundleResponse?.result?.tx;
  const approvalTx = approvalResult?.tx;

  if (!approvalResult?.amount || !approvalResult.spender || !approvalResult.token || !bundleTx) {
    return {
      executionReadiness: "preview_only",
      executionSteps: [],
      approvals: ["Preview payload is missing the raw fxSAVE execution transactions"],
      transactions: [],
      message:
        "The fxSAVE preview built successfully, but the execution payload was incomplete so live submission stays disabled.",
    };
  }

  const requiredAllowance = BigInt(approvalResult.amount);
  const currentAllowance = await erc20Allowance(
    approvalResult.token,
    wallet,
    approvalResult.spender,
  );
  const bankrReady = await isBankrReady();
  const executionSteps: ExecutionStep[] = [];

  if (currentAllowance < requiredAllowance) {
    executionSteps.push({
      id: "approve-fxusd",
      kind: "approval",
      description: "Approve fxUSD for the fxSAVE bundle router on Base",
      transaction: normalizeBankrTransaction({
        ...approvalTx,
        chainId: 8453,
      }),
    });
  }

  executionSteps.push({
    id: "submit-fxsave-bundle",
    kind: "bundle",
    description: "Submit the fxSAVE mint bundle on Base",
    transaction: normalizeBankrTransaction({
      ...bundleTx,
      chainId: 8453,
    }),
  });

  const approvals =
    currentAllowance < requiredAllowance
      ? ["Approve fxUSD for the fxSAVE router on Base"]
      : ["No new approval is needed. Current allowance already covers this amount."];
  const transactions = executionSteps.map((step) => step.description);

  if (!bankrReady) {
    return {
      executionReadiness: "preview_only",
      executionSteps,
      approvals,
      transactions,
      message:
        "The fxSAVE route is execution-ready, but Bankr credentials are not configured so the plan remains preview-only.",
    };
  }

  return {
    executionReadiness: "ready",
    executionPath: "bankr-fxsave",
    executionSteps,
    approvals,
    transactions,
    message:
      currentAllowance < requiredAllowance
        ? "This fxSAVE route is ready for live execution through Bankr. It will submit one Base approval and then the fxSAVE bundle."
        : "This fxSAVE route is ready for live execution through Bankr. Approval is already in place, so only the fxSAVE bundle will be submitted.",
  };
}

export async function buildExecutionPlan(input: {
  instruction: string;
  wallet?: string;
  profile?: string;
  recommendationId?: string;
  planOnly?: boolean;
}) {
  const recommendationState = await getBestNextAction({
    wallet: input.wallet,
    profile: input.profile,
  });
  const fallbackAction =
    recommendationState.recommendation?.action ?? "hold_current_allocation";
  const parsedAction = resolveAction(input.instruction, fallbackAction);
  const matchedRecommendation = pickCandidateByInstruction({
    instruction: input.instruction,
    recommendationId: input.recommendationId,
    candidates: recommendationState.candidates,
    fallback: recommendationState.recommendation,
    parsedAction,
  });
  const resolvedAction = matchedRecommendation?.action ?? parsedAction;
  const details = buildGenericPlanDetails(resolvedAction);
  let previewPayload: unknown = null;
  let message =
    "This is a preview-first execution plan. Live transaction sending remains disabled until explicit execution adapters are connected.";
  let executionReadiness: ExecutionPlan["executionReadiness"] = "preview_only";
  let executionPath: ExecutionPlan["executionPath"] | undefined;
  let executionSteps: ExecutionStep[] = [];
  let approvals = details.approvals;
  let transactions = details.transactions;

  if (
    matchedRecommendation?.planner &&
    matchedRecommendation.planner !== "manual" &&
    isLiveWallet(input.wallet) &&
    matchedRecommendation.plannerArgs?.amount
  ) {
    try {
      previewPayload = await buildPlannerPreview({
        planner: matchedRecommendation.planner,
        wallet: input.wallet,
        amount: matchedRecommendation.plannerArgs.amount,
        vaultAddress: matchedRecommendation.plannerArgs.vaultAddress,
        marketKey: matchedRecommendation.plannerArgs.marketKey,
      });

      if (
        matchedRecommendation.action === "deploy_idle_fxusd" &&
        matchedRecommendation.planner === "fxsave"
      ) {
        const liveSupport = await buildFxSaveExecutionSupport(input.wallet, previewPayload);
        executionReadiness = liveSupport.executionReadiness;
        executionPath = liveSupport.executionPath;
        executionSteps = liveSupport.executionSteps;
        approvals = liveSupport.approvals;
        transactions = liveSupport.transactions;
        message = liveSupport.message;
      } else {
        message =
          "Preview plan was built from the real planner adapter for the selected route. Live execution is still limited to the fxSAVE deploy path.";
      }
    } catch (error) {
      message = `Planner preview failed, so the generic preview plan is being used instead: ${toErrorMessage(error)}`;
    }
  }

  const plan: ExecutionPlan = {
    id: `plan-${Date.now()}`,
    instruction: input.instruction,
    action: resolvedAction,
    title: details.title,
    planOnly: input.planOnly ?? true,
    basedOnRecommendationId: matchedRecommendation?.id,
    approvals,
    transactions,
    preflightChecks: details.preflightChecks,
    previewPath: details.previewPath,
    previewSummary: details.previewSummary,
    executionReadiness,
    executionPath,
    executionSteps,
    status: "preview_ready",
    previewPayload,
    message,
  };

  return saveExecutionPlan(plan);
}

export async function executePlan(input: {
  planId?: string;
  confirm?: boolean;
}): Promise<ExecutionResult> {
  if (!input.planId) {
    return {
      planId: "missing",
      status: "confirmation_required",
      executed: false,
      message: "Provide a planId from build_execution_plan before attempting execution.",
    };
  }

  const plan = getExecutionPlan(input.planId);

  if (!plan) {
    return {
      planId: input.planId,
      status: "confirmation_required",
      executed: false,
      message: "Unknown planId. Build a fresh preview plan first.",
    };
  }

  if (!input.confirm) {
    return {
      planId: plan.id,
      status: "confirmation_required",
      executionReadiness: plan.executionReadiness,
      executed: false,
      nextStep:
        "Re-run execute_plan with confirm=true after reviewing the preview details.",
      message:
        "Preview-first guardrail is working. Execution requires explicit confirmation after the preview is reviewed.",
    };
  }

  if (
    plan.executionReadiness !== "ready" ||
    plan.executionPath !== "bankr-fxsave" ||
    !plan.executionSteps ||
    plan.executionSteps.length === 0
  ) {
    return {
      planId: plan.id,
      status: "preview_only",
      executionReadiness: plan.executionReadiness,
      executed: false,
      message:
        "This plan does not have a live execution path yet. It can be previewed, but it cannot be broadcast.",
    };
  }

  const submittedSteps: NonNullable<ExecutionResult["submittedSteps"]> = [];

  for (const step of plan.executionSteps) {
    try {
      const result = await submitBankrTransaction({
        transaction: step.transaction,
        description: `fx-agent ${plan.id}: ${step.description}`,
        waitForConfirmation: true,
      });

      submittedSteps.push({
        id: step.id,
        kind: step.kind,
        transactionHash: result.transactionHash,
        status: result.status,
        chainId: result.chainId,
      });
    } catch (error) {
      return {
        planId: plan.id,
        status: "partial_failure",
        executionReadiness: plan.executionReadiness,
        executed: false,
        submittedSteps,
        message: `Live execution stopped during ${step.kind}: ${formatBankrError(error)}`,
      };
    }
  }

  return {
    planId: plan.id,
    status: "executed",
    executionReadiness: plan.executionReadiness,
    executed: true,
    submittedSteps,
    message:
      submittedSteps.length === 1
        ? "Submitted 1 live Base transaction through Bankr for the fxSAVE route."
        : `Submitted ${submittedSteps.length} live Base transactions through Bankr for the fxSAVE route.`,
  };
}
