import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
} from "remotion";

const bg =
  "radial-gradient(circle at top left, rgba(51,120,214,0.20) 0%, rgba(51,120,214,0) 34%), linear-gradient(135deg, #07111b 0%, #0e1d31 48%, #0b1322 100%)";
const panel = "rgba(15, 24, 40, 0.92)";
const panelBorder = "rgba(255,255,255,0.08)";
const text = "#f4f7fc";
const muted = "#9db2ce";
const accent = "#53a8ff";
const accentSoft = "rgba(83,168,255,0.14)";
const green = "#79efab";
const yellow = "#f2d56e";
const red = "#ff7d7d";

const shellFont =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace";
const sansFont =
  "Avenir Next, Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";

const sectionNames = [
  "Problem",
  "Promise",
  "Single Wallet",
  "Portfolio",
  "Risk",
  "Preview",
  "Close",
];

const fadeUp = (frame: number, start: number, duration = 18) => ({
  opacity: interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  }),
  transform: `translateY(${interpolate(frame, [start, start + duration], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  })}px)`,
});

const growIn = (frame: number, start: number) =>
  spring({
    frame: frame - start,
    fps: 30,
    config: {
      damping: 200,
      stiffness: 170,
      mass: 0.85,
    },
  });

const Card: React.FC<{
  title?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({title, style, children}) => {
  return (
    <div
      style={{
        background: panel,
        border: `1px solid ${panelBorder}`,
        borderRadius: 28,
        boxShadow: "0 28px 90px rgba(0,0,0,0.30)",
        padding: 28,
        ...style,
      }}
    >
      {title ? (
        <div
          style={{
            fontSize: 20,
            color: muted,
            fontFamily: sansFont,
            marginBottom: 18,
            letterSpacing: 0.3,
          }}
        >
          {title}
        </div>
      ) : null}
      {children}
    </div>
  );
};

const SceneShell: React.FC<{
  step: number;
  label: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({step, label, title, subtitle, children}) => {
  const frame = useCurrentFrame();
  const grow = growIn(frame, 0);

  return (
    <AbsoluteFill
      style={{
        background: bg,
        color: text,
        padding: "44px 56px 52px",
        fontFamily: sansFont,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
        }}
      >
        <div style={{display: "flex", alignItems: "center", gap: 14}}>
          <div
            style={{
              borderRadius: 999,
              padding: "10px 16px",
              background: accentSoft,
              color: accent,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: 0.3,
            }}
          >
            {label}
          </div>
          <div style={{fontSize: 18, color: muted}}>
            Step {step} of {sectionNames.length}
          </div>
        </div>
        <Progress step={step - 1} />
      </div>

      <div
        style={{
          ...fadeUp(frame, 0, 20),
          display: "flex",
          flexDirection: "column",
          gap: 10,
          marginBottom: 26,
        }}
      >
        <div
          style={{
            fontSize: 60,
            lineHeight: 1.03,
            fontWeight: 800,
            letterSpacing: -1.4,
            maxWidth: 1080,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 26,
            color: muted,
            lineHeight: 1.38,
            maxWidth: 1120,
          }}
        >
          {subtitle}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          transform: `scale(${0.98 + grow * 0.02})`,
          opacity: grow,
          display: "flex",
          minHeight: 0,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

const Progress: React.FC<{step: number}> = ({step}) => {
  return (
    <div style={{display: "flex", gap: 8}}>
      {sectionNames.map((name, index) => (
        <div
          key={name}
          style={{
            width: index === step ? 54 : 26,
            height: 8,
            borderRadius: 999,
            background: index <= step ? accent : "rgba(255,255,255,0.12)",
            transition: "all 200ms ease",
          }}
        />
      ))}
    </div>
  );
};

const StatPill: React.FC<{
  label: string;
  value: string;
  tone?: "default" | "good" | "warn" | "bad";
}> = ({label, value, tone = "default"}) => {
  const toneColor =
    tone === "good" ? green : tone === "warn" ? yellow : tone === "bad" ? red : accent;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: "16px 18px",
        borderRadius: 20,
        border: `1px solid ${panelBorder}`,
        background: "rgba(255,255,255,0.03)",
      }}
    >
      <div style={{fontSize: 16, color: muted}}>{label}</div>
      <div style={{fontSize: 30, fontWeight: 700, color: toneColor}}>{value}</div>
    </div>
  );
};

const Terminal: React.FC<{
  command: string;
  lines: string[];
  frameOffset?: number;
  style?: React.CSSProperties;
}> = ({command, lines, frameOffset = 0, style}) => {
  const frame = useCurrentFrame();
  const visibleLines = Math.min(
    lines.length,
    Math.floor(
      interpolate(frame, [frameOffset, frameOffset + 55], [0, lines.length], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      }),
    ),
  );

  return (
    <Card
      style={{
        padding: 0,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          height: 46,
          display: "flex",
          alignItems: "center",
          gap: 10,
          borderBottom: `1px solid ${panelBorder}`,
          padding: "0 18px",
        }}
      >
        {["#ff5f57", "#febc2e", "#28c840"].map((dot) => (
          <div
            key={dot}
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              background: dot,
            }}
          />
        ))}
      </div>
      <div
        style={{
          padding: 22,
          fontFamily: shellFont,
          fontSize: 22,
          lineHeight: 1.52,
          color: text,
          whiteSpace: "pre-wrap",
        }}
      >
        <div style={{color: green}}>{`$ ${command}`}</div>
        <div style={{marginTop: 14}}>
          {lines.slice(0, visibleLines).map((line, index) => {
            const color = line.startsWith("Quick read")
              ? accent
              : line.startsWith("- Move:")
                ? yellow
                : line.startsWith("- Wallet:")
                  ? accent
                  : line.startsWith("- Why:")
                    ? green
                    : text;

            return (
              <div key={`${line}-${index}`} style={{color}}>
                {line}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};

const Dashboard: React.FC<{
  title: string;
  subtitle: string;
  metrics: Array<{label: string; value: string; tone?: "default" | "good" | "warn" | "bad"}>;
  sections: Array<{title: string; body: string; tone?: "default" | "good" | "warn" | "bad"}>;
  style?: React.CSSProperties;
}> = ({title, subtitle, metrics, sections, style}) => {
  return (
    <Card
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 22,
        ...style,
      }}
    >
      <div style={{display: "flex", flexDirection: "column", gap: 10}}>
        <div style={{fontSize: 28, fontWeight: 800}}>{title}</div>
        <div style={{fontSize: 20, color: muted, lineHeight: 1.4}}>{subtitle}</div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 14,
        }}
      >
        {metrics.map((metric) => (
          <StatPill key={metric.label} {...metric} />
        ))}
      </div>

      <div style={{display: "flex", flexDirection: "column", gap: 14}}>
        {sections.map((section) => {
          const borderColor =
            section.tone === "good"
              ? green
              : section.tone === "warn"
                ? yellow
                : section.tone === "bad"
                  ? red
                  : accent;

          return (
            <div
              key={section.title}
              style={{
                borderRadius: 20,
                border: `1px solid ${panelBorder}`,
                borderLeft: `6px solid ${borderColor}`,
                background: "rgba(255,255,255,0.03)",
                padding: "16px 18px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{fontSize: 18, color: muted}}>{section.title}</div>
              <div style={{fontSize: 22, lineHeight: 1.42}}>{section.body}</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

const ProblemScene = () => {
  const frame = useCurrentFrame();
  const cards = [
    {title: "Wallet A", body: "idle fxUSD + fxSAVE", top: 150, left: 90},
    {title: "Wallet B", body: "BTC leverage", top: 310, left: 210},
    {title: "Yield apps", body: "fxSAVE · Morpho", top: 130, left: 760},
    {title: "Risk checks", body: "LTV · liquidation", top: 340, left: 880},
  ];

  return (
    <SceneShell
      step={1}
      label="Problem"
      title="DeFi usually makes you open too many places."
      subtitle="Wallets, yield apps, leverage pages, and risk math all live in different views. New users do not want a tool shelf. They want one clear answer."
    >
      <div style={{position: "relative", width: "100%", height: "100%"}}>
        {cards.map((card, index) => {
          const progress = growIn(frame, 4 + index * 6);
          return (
            <Card
              key={card.title}
              style={{
                position: "absolute",
                width: 320,
                top: card.top,
                left: card.left,
                transform: `translateY(${(1 - progress) * 20}px) rotate(${index % 2 === 0 ? -2 : 2}deg)`,
                opacity: progress,
                zIndex: index + 1,
              }}
            >
              <div style={{fontSize: 18, color: muted, marginBottom: 10}}>{card.title}</div>
              <div style={{fontSize: 32, lineHeight: 1.18, fontWeight: 700}}>{card.body}</div>
            </Card>
          );
        })}

        <div
          style={{
            position: "absolute",
            inset: "120px 160px 80px 160px",
            borderRadius: 32,
            border: "1px dashed rgba(255,255,255,0.14)",
          }}
        />

        <div
          style={{
            position: "absolute",
            right: 70,
            bottom: 54,
            padding: "18px 22px",
            borderRadius: 20,
            background: accentSoft,
            border: `1px solid ${panelBorder}`,
            fontSize: 26,
            fontWeight: 700,
            color: accent,
            ...fadeUp(frame, 26, 20),
          }}
        >
          Too many views. No clear next move.
        </div>
      </div>
    </SceneShell>
  );
};

const PromiseScene = () => {
  return (
    <SceneShell
      step={2}
      label="Promise"
      title="FX Agent cuts that down to one simple flow."
      subtitle="Read the wallet, give one main move, and show a safe preview before anything happens."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.08fr 0.92fr",
          gap: 24,
          width: "100%",
          alignItems: "stretch",
        }}
      >
        <Card
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 18,
          }}
        >
          <StatPill label="Step 1" value="Read your wallet" />
          <StatPill label="Step 2" value="One main move" tone="good" />
          <StatPill label="Step 3" value="Safe preview" tone="warn" />
        </Card>

        <Card title="Product rule">
          <div
            style={{
              fontSize: 34,
              lineHeight: 1.2,
              fontWeight: 800,
              maxWidth: 460,
            }}
          >
            One portfolio.
            <br />
            One main move.
          </div>
          <div style={{marginTop: 14, fontSize: 22, lineHeight: 1.45, color: muted}}>
            The first screen should tell the user what matters first, what to do, and why now.
          </div>
        </Card>
      </div>
    </SceneShell>
  );
};

const SingleWalletScene = () => {
  return (
    <SceneShell
      step={3}
      label="Single wallet"
      title="Start with one wallet."
      subtitle="This is the fastest path for a new user. It shows what is in the wallet, what matters now, and a safe execution preview."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.04fr 0.96fr",
          gap: 24,
          width: "100%",
          alignItems: "stretch",
        }}
      >
        <Terminal
          command="npm run demo -- --wallet 0x705f...7d4f --profile balanced"
          frameOffset={12}
          lines={[
            "Portfolio Snapshot",
            "- Idle fxUSD: 0.2399",
            "- Yield Book: fxSAVE",
            "- Leverage Book: none",
            "",
            "Best Next Action",
            "- Move: Hold current allocation",
            "- Why: Size is too small to justify churn.",
            "",
            "Execution Preview",
            "- Route: fxSAVE",
            "- Mode: preview only",
          ]}
        />

        <Dashboard
          title="What the user understands fast"
          subtitle="The product does not start with protocol menus. It starts with the wallet and one plain-English answer."
          metrics={[
            {label: "Idle fxUSD", value: "0.2399"},
            {label: "Yield", value: "fxSAVE", tone: "good"},
            {label: "Leverage", value: "none"},
            {label: "Main move", value: "Hold", tone: "warn"},
          ]}
          sections={[
            {
              title: "Why this is good for MVP",
              body: "A new user can understand the state of the wallet in one screen.",
              tone: "good",
            },
            {
              title: "What comes next",
              body: "Only after the user understands the wallet do we show the preview path.",
            },
          ]}
        />
      </div>
    </SceneShell>
  );
};

const PortfolioScene = () => {
  return (
    <SceneShell
      step={4}
      label="Portfolio"
      title="Then read the full book across wallets."
      subtitle="If yield sits in one wallet and leverage sits in another wallet, FX Agent saves them as one portfolio and still gives one answer."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "0.95fr 1.05fr",
          gap: 24,
          width: "100%",
          alignItems: "stretch",
        }}
      >
        <div style={{display: "flex", flexDirection: "column", gap: 18}}>
          <Terminal
            command='npm run portfolio -- save --name my-book --wallets 0x705f...7d4f,0x88ca...381C --note "main book"'
            frameOffset={8}
            lines={[
              "Saved portfolio my-book with 2 wallets.",
              "",
              "Now you can ask about the whole book:",
              "npm run demo -- --portfolio my-book --profile balanced",
            ]}
            style={{flex: 1}}
          />
          <Terminal
            command="npm run demo -- --portfolio my-book --profile balanced"
            frameOffset={30}
            lines={[
              "Quick read:",
              "- Wallet: 0x88ca...381C",
              "- Move: Reduce BTC long leverage now",
              "- Why: Risk level is 75% (high).",
            ]}
          />
        </div>

        <Dashboard
          title="Why this matters"
          subtitle="A portfolio view should do three things and stop there."
          metrics={[
            {label: "Wallets", value: "2"},
            {label: "Yield wallet", value: "0x705f", tone: "good"},
            {label: "Risk wallet", value: "0x88ca", tone: "bad"},
            {label: "Main move", value: "Reduce leverage", tone: "warn"},
          ]}
          sections={[
            {
              title: "1. Which wallet matters first",
              body: "Point to one wallet, not many.",
            },
            {
              title: "2. What to do",
              body: "Give one main move, not a stack of competing ideas.",
              tone: "good",
            },
            {
              title: "3. Why now",
              body: "Explain the reason in one short sentence.",
            },
          ]}
        />
      </div>
    </SceneShell>
  );
};

const RiskScene = () => {
  return (
    <SceneShell
      step={5}
      label="Risk"
      title="Risk should sound like plain English."
      subtitle="The user should not need to decode protocol terms before understanding what is at stake."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 24,
          width: "100%",
          alignItems: "stretch",
        }}
      >
        <Dashboard
          title="Simple view"
          subtitle="This is the shape that works best for a new user."
          metrics={[
            {label: "You borrowed", value: "6,000 fxUSD", tone: "warn"},
            {label: "You locked", value: "0.1184 WBTC"},
            {label: "Risk level", value: "75% (high)", tone: "bad"},
            {label: "Next move", value: "Reduce leverage", tone: "good"},
          ]}
          sections={[
            {
              title: "Why this is better",
              body: "Lead with meaning first. Keep LTV and liquidation terms in the details layer.",
            },
          ]}
        />

        <Card title="Language rule">
          <div style={{display: "flex", flexDirection: "column", gap: 16}}>
            <div style={{fontSize: 24, color: muted}}>Use these labels on the first screen:</div>
            <div style={{fontSize: 34, fontWeight: 700}}>You borrowed</div>
            <div style={{fontSize: 34, fontWeight: 700}}>You locked</div>
            <div style={{fontSize: 34, fontWeight: 700}}>Risk level</div>
            <div style={{fontSize: 34, fontWeight: 700}}>Risk line</div>
            <div style={{fontSize: 22, lineHeight: 1.45, color: muted, marginTop: 8}}>
              The point is not to remove precision. The point is to make the meaning obvious before the jargon appears.
            </div>
          </div>
        </Card>
      </div>
    </SceneShell>
  );
};

const PreviewScene = () => {
  return (
    <SceneShell
      step={6}
      label="Preview"
      title="Only then show the execution preview."
      subtitle="Portfolio mode is for understanding. Single-wallet mode is where preview and execution stay clear and safe."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.02fr 0.98fr",
          gap: 24,
          width: "100%",
          alignItems: "stretch",
        }}
      >
        <Terminal
          command="npm run demo -- --wallet 0x88ca...381C --profile balanced"
          frameOffset={12}
          lines={[
            "Best Next Action",
            "- Move: Reduce BTC long leverage now",
            "- Why: Risk level is 75% (high).",
            "",
            "Execution Preview",
            "- Action: reduce_leverage_risk",
            "- Readiness: preview only",
            "- Safety: review before action",
          ]}
        />

        <Dashboard
          title="Why this order matters"
          subtitle="It keeps the product simple and prevents sending the right move to the wrong wallet."
          metrics={[
            {label: "Portfolio view", value: "understand first"},
            {label: "Wallet view", value: "act second", tone: "good"},
            {label: "Main move", value: "one only", tone: "warn"},
            {label: "Execution", value: "safe preview", tone: "good"},
          ]}
          sections={[
            {
              title: "Good product rule",
              body: "Portfolio first. Single wallet second.",
              tone: "good",
            },
            {
              title: "What the user feels",
              body: "The flow is clear, calm, and easy to trust.",
            },
          ]}
        />
      </div>
    </SceneShell>
  );
};

const ClosingScene = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame, [0, 75], [0.98, 1], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <SceneShell
      step={7}
      label="Close"
      title="FX Agent makes the product feel simple."
      subtitle="Not by hiding the system, but by putting the system in the right order for the user."
    >
      <div
        style={{
          width: "100%",
          display: "grid",
          gridTemplateColumns: "1fr",
          gap: 24,
          alignItems: "center",
        }}
      >
        <Card
          style={{
            padding: "36px 40px",
            transform: `scale(${pulse})`,
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 20,
          }}
        >
          <StatPill label="1" value="Read the book" />
          <StatPill label="2" value="One main move" tone="good" />
          <StatPill label="3" value="Safe preview" tone="warn" />
        </Card>

        <Card
          style={{
            background:
              "linear-gradient(135deg, rgba(83,168,255,0.16) 0%, rgba(83,168,255,0.08) 100%)",
            borderColor: "rgba(83,168,255,0.32)",
          }}
        >
          <div style={{fontSize: 24, color: muted, marginBottom: 12}}>FX Agent MVP</div>
          <div
            style={{
              fontSize: 72,
              lineHeight: 1.02,
              fontWeight: 800,
              maxWidth: 1180,
              letterSpacing: -1.6,
            }}
          >
            Stop giving users a tool shelf.
            <br />
            Give them the next move.
          </div>
        </Card>
      </div>
    </SceneShell>
  );
};

export const FXAgentMvpDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const vignette = interpolate(frame, [0, 719], [0.10, 0.22], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{background: bg}}>
      <Sequence from={0} durationInFrames={105}>
        <ProblemScene />
      </Sequence>
      <Sequence from={105} durationInFrames={90}>
        <PromiseScene />
      </Sequence>
      <Sequence from={195} durationInFrames={105}>
        <SingleWalletScene />
      </Sequence>
      <Sequence from={300} durationInFrames={120}>
        <PortfolioScene />
      </Sequence>
      <Sequence from={420} durationInFrames={105}>
        <RiskScene />
      </Sequence>
      <Sequence from={525} durationInFrames={105}>
        <PreviewScene />
      </Sequence>
      <Sequence from={630} durationInFrames={90}>
        <ClosingScene />
      </Sequence>

      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at center, transparent 30%, rgba(0,0,0,${vignette}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
