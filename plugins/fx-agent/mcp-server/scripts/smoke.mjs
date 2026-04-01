const wallet = process.env.FX_AGENT_TEST_WALLET ?? "0x1111111111111111111111111111111111111111";

async function main() {
  const { getPortfolioOverview } = await import("../dist/services/portfolio-service.js");
  const { getLeverageOpportunities } = await import("../dist/services/leverage-service.js");
  const { getBestNextAction } = await import("../dist/services/recommendation-service.js");
  const { buildExecutionPlan, executePlan } = await import(
    "../dist/services/execution-service.js"
  );

  const checks = [
    {
      name: "portfolio",
      run: async () => {
        const result = await getPortfolioOverview(wallet);
        return {
          wallet: result.wallet,
          source: result.source,
          totalValueUsd: result.totalValueUsd,
          idleFxUsd: result.idleFxUsd,
          warningCount: result.warnings?.length ?? 0,
        };
      },
    },
    {
      name: "leverage-opportunities",
      run: async () => {
        const result = await getLeverageOpportunities(wallet, "balanced");
        return {
          source: result.source,
          opportunityCount: result.opportunities.length,
          topCall: result.topOpportunity?.title ?? null,
          warningCount: result.warnings?.length ?? 0,
        };
      },
    },
    {
      name: "best-next-action",
      run: async () => {
        const result = await getBestNextAction({ wallet });
        return {
          source: result.source,
          action: result.recommendation?.action ?? null,
          title: result.recommendation?.title ?? null,
          confidence: result.recommendation?.confidence ?? null,
          warningCount: result.warnings?.length ?? 0,
        };
      },
    },
    {
      name: "execution-preview",
      run: async () => {
        const plan = await buildExecutionPlan({
          instruction: "Execute the recommended action",
          wallet,
        });
        const confirmationGate = await executePlan({ planId: plan.id });

        return {
          planId: plan.id,
          action: plan.action,
          status: plan.status,
          executionReadiness: plan.executionReadiness,
          hasPreviewPayload: Boolean(plan.previewPayload),
          confirmationStatus: confirmationGate.status,
        };
      },
    },
    {
      name: "fxsave-live-path",
      run: async () => {
        const plan = await buildExecutionPlan({
          instruction: "Deploy idle fxUSD into fxSAVE",
          wallet,
        });

        return {
          action: plan.action,
          readiness: plan.executionReadiness,
          route: plan.executionPath ?? null,
          stepCount: plan.executionSteps?.length ?? 0,
        };
      },
    },
  ];

  let hasFailure = false;

  for (const check of checks) {
    try {
      const result = await check.run();
      console.log(`PASS ${check.name}`);
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      hasFailure = true;
      console.error(`FAIL ${check.name}`);
      console.error(error instanceof Error ? error.message : String(error));
    }
  }

  if (hasFailure) {
    process.exitCode = 1;
  }
}

await main();
