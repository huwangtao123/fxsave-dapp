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
  "radial-gradient(circle at top left, rgba(83,168,255,0.25) 0%, rgba(83,168,255,0) 35%), linear-gradient(135deg, #050c15 0%, #0b1524 55%, #060d18 100%)";
const panel = "rgba(13, 21, 35, 0.88)";
const border = "rgba(255,255,255,0.08)";
const text = "#f4f7fc";
const muted = "#9db2ce";
const accent = "#53a8ff";
const accent2 = "#8cc8ff";
const green = "#79efab";
const yellow = "#f2d56e";
const red = "#ff7d7d";
const sans =
  "Avenir Next, Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
const mono =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace";

const fadeUp = (frame: number, start: number, duration = 16) => ({
  opacity: interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  }),
  transform: `translateY(${interpolate(frame, [start, start + duration], [28, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  })}px)`,
});

const scaleIn = (frame: number, start: number) =>
  spring({
    frame: frame - start,
    fps: 30,
    config: {
      damping: 180,
      stiffness: 180,
      mass: 0.9,
    },
  });

const FrameShell: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const vignette = interpolate(frame, [0, 809], [0.10, 0.22], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: bg,
        color: text,
        fontFamily: sans,
      }}
    >
      {children}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at center, transparent 26%, rgba(0,0,0,${vignette}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const Panel: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({children, style}) => (
  <div
    style={{
      background: panel,
      border: `1px solid ${border}`,
      borderRadius: 28,
      boxShadow: "0 30px 90px rgba(0,0,0,0.32)",
      ...style,
    }}
  >
    {children}
  </div>
);

const Kicker: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 16px",
      borderRadius: 999,
      background: "rgba(83,168,255,0.14)",
      border: `1px solid ${border}`,
      color: accent2,
      fontSize: 18,
      fontWeight: 700,
      letterSpacing: 0.4,
    }}
  >
    {children}
  </div>
);

const Hero = () => {
  const frame = useCurrentFrame();
  const words = [
    "Too many wallets.",
    "Too many dashboards.",
    "Too much DeFi noise.",
  ];

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "88px 96px", justifyContent: "center"}}>
        <div style={{display: "flex", flexDirection: "column", gap: 22}}>
          <div style={fadeUp(frame, 0, 16)}>
            <Kicker>FX Agent v0.2.0</Kicker>
          </div>
          <div
            style={{
              ...fadeUp(frame, 6, 18),
              fontSize: 94,
              lineHeight: 0.98,
              fontWeight: 800,
              letterSpacing: -2.4,
              maxWidth: 1160,
            }}
          >
            Stop opening five places
            <br />
            to understand one portfolio.
          </div>
          <div
            style={{
              ...fadeUp(frame, 12, 18),
              display: "flex",
              gap: 14,
              flexWrap: "wrap",
              marginTop: 6,
            }}
          >
            {words.map((word, index) => (
              <div
                key={word}
                style={{
                  padding: "14px 18px",
                  borderRadius: 18,
                  border: `1px solid ${border}`,
                  background: "rgba(255,255,255,0.04)",
                  color: index === 2 ? yellow : muted,
                  fontSize: 28,
                  fontWeight: 600,
                }}
              >
                {word}
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const Problem = () => {
  const frame = useCurrentFrame();
  const cards = [
    {title: "Wallet A", body: "fxSAVE + idle fxUSD", left: 90, top: 180},
    {title: "Wallet B", body: "BTC leverage", left: 280, top: 420},
    {title: "Morpho", body: "vault + lending", left: 940, top: 170},
    {title: "Risk page", body: "LTV + liquidation", left: 1060, top: 420},
  ];

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "72px 78px"}}>
        <div style={{display: "flex", flexDirection: "column", gap: 18}}>
          <div style={fadeUp(frame, 0, 14)}>
            <Kicker>The old way</Kicker>
          </div>
          <div
            style={{
              ...fadeUp(frame, 6, 16),
              fontSize: 76,
              lineHeight: 1.02,
              fontWeight: 800,
              letterSpacing: -1.8,
              maxWidth: 1180,
            }}
          >
            One user question.
            <br />
            Four disconnected screens.
          </div>
        </div>

        <div style={{position: "relative", width: "100%", height: "100%", marginTop: 22}}>
          {cards.map((card, index) => {
            const show = scaleIn(frame, 10 + index * 5);
            return (
              <Panel
                key={card.title}
                style={{
                  position: "absolute",
                  width: 360,
                  padding: 24,
                  left: card.left,
                  top: card.top,
                  transform: `translateY(${(1 - show) * 20}px) rotate(${index % 2 === 0 ? -3 : 3}deg) scale(${0.94 + show * 0.06})`,
                  opacity: show,
                }}
              >
                <div style={{fontSize: 18, color: muted, marginBottom: 10}}>{card.title}</div>
                <div style={{fontSize: 34, lineHeight: 1.12, fontWeight: 700}}>{card.body}</div>
              </Panel>
            );
          })}

          <div
            style={{
              position: "absolute",
              left: 520,
              top: 300,
              padding: "18px 22px",
              borderRadius: 22,
              background: "rgba(255,125,125,0.14)",
              border: `1px solid rgba(255,125,125,0.30)`,
              color: red,
              fontSize: 28,
              fontWeight: 700,
              ...fadeUp(frame, 28, 16),
            }}
          >
            The user still does not know what to do next.
          </div>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const Solution = () => {
  const frame = useCurrentFrame();
  const steps = [
    {label: "Read the wallet", color: accent},
    {label: "Give one main move", color: green},
    {label: "Show a safe preview", color: yellow},
  ];

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "88px 90px", justifyContent: "center"}}>
        <div style={{display: "flex", flexDirection: "column", gap: 28}}>
          <div style={fadeUp(frame, 0, 14)}>
            <Kicker>The product rule</Kicker>
          </div>
          <div
            style={{
              ...fadeUp(frame, 6, 16),
              fontSize: 88,
              lineHeight: 0.98,
              fontWeight: 800,
              letterSpacing: -2.2,
              maxWidth: 1240,
            }}
          >
            FX Agent turns that mess
            <br />
            into one simple flow.
          </div>
          <div style={{display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18}}>
            {steps.map((step, index) => (
              <Panel
                key={step.label}
                style={{
                  padding: 28,
                  transform: `translateY(${interpolate(frame, [14 + index * 4, 30 + index * 4], [26, 0], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: Easing.out(Easing.cubic),
                  })}px)`,
                  opacity: interpolate(frame, [14 + index * 4, 30 + index * 4], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                <div style={{fontSize: 18, color: muted, marginBottom: 12}}>Step {index + 1}</div>
                <div style={{fontSize: 40, lineHeight: 1.08, fontWeight: 800, color: step.color}}>
                  {step.label}
                </div>
              </Panel>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const WalletDemo = () => {
  const frame = useCurrentFrame();

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "74px 82px"}}>
        <div style={{display: "grid", gridTemplateColumns: "1.02fr 0.98fr", gap: 24, height: "100%"}}>
          <Panel style={{padding: 0, overflow: "hidden"}}>
            <div
              style={{
                height: 48,
                borderBottom: `1px solid ${border}`,
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "0 18px",
              }}
            >
              {["#ff5f57", "#febc2e", "#28c840"].map((dot) => (
                <div key={dot} style={{width: 12, height: 12, borderRadius: 999, background: dot}} />
              ))}
            </div>
            <div
              style={{
                padding: 24,
                fontFamily: mono,
                fontSize: 23,
                lineHeight: 1.52,
                whiteSpace: "pre-wrap",
              }}
            >
              <div style={{color: green}}>$ npm run demo -- --wallet 0x705f...7d4f --profile balanced</div>
              <div style={{marginTop: 16, ...fadeUp(frame, 8, 18)}}>
                Portfolio Snapshot{"\n"}
                - Idle fxUSD: 0.2399{"\n"}
                - Yield Book: fxSAVE{"\n"}
                - Leverage Book: none{"\n\n"}
                Best Next Action{"\n"}
                - Move: Hold current allocation{"\n"}
                - Why: Size is too small to justify churn.{"\n\n"}
                Execution Preview{"\n"}
                - Route: fxSAVE{"\n"}
                - Mode: preview only
              </div>
            </div>
          </Panel>

          <div style={{display: "flex", flexDirection: "column", justifyContent: "center", gap: 18}}>
            <div style={fadeUp(frame, 0, 14)}>
              <Kicker>Single-wallet mode</Kicker>
            </div>
            <div
              style={{
                ...fadeUp(frame, 6, 16),
                fontSize: 72,
                lineHeight: 1,
                fontWeight: 800,
                letterSpacing: -1.7,
              }}
            >
              New user.
              <br />
              One wallet.
              <br />
              One answer.
            </div>
            <div style={{fontSize: 28, color: muted, lineHeight: 1.42, maxWidth: 560}}>
              Start simple. Understand the wallet first. Only then show the preview path.
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const PortfolioDemo = () => {
  const frame = useCurrentFrame();

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "74px 82px"}}>
        <div style={{display: "grid", gridTemplateColumns: "0.98fr 1.02fr", gap: 24, height: "100%"}}>
          <div style={{display: "flex", flexDirection: "column", justifyContent: "center", gap: 18}}>
            <div style={fadeUp(frame, 0, 14)}>
              <Kicker>Portfolio mode</Kicker>
            </div>
            <div
              style={{
                ...fadeUp(frame, 6, 16),
                fontSize: 70,
                lineHeight: 1,
                fontWeight: 800,
                letterSpacing: -1.6,
                maxWidth: 620,
              }}
            >
              More than one wallet?
              <br />
              Save them as one portfolio.
            </div>
            <div style={{fontSize: 28, color: muted, lineHeight: 1.42, maxWidth: 560}}>
              Yield can sit in one wallet. Leverage can sit in another. The product should still give one main move.
            </div>
          </div>

          <Panel style={{padding: 26, display: "flex", flexDirection: "column", gap: 18}}>
            <div style={{fontSize: 18, color: muted}}>Quick read</div>
            <div
              style={{
                padding: 18,
                borderRadius: 22,
                border: `1px solid ${border}`,
                background: "rgba(255,255,255,0.04)",
                ...fadeUp(frame, 10, 16),
              }}
            >
              <div style={{fontSize: 24, color: muted, marginBottom: 12}}>Portfolio: my-book</div>
              <div style={{fontSize: 32, fontWeight: 800, marginBottom: 10}}>Wallet: 0x88ca...381C</div>
              <div style={{fontSize: 40, fontWeight: 800, color: yellow, lineHeight: 1.1, marginBottom: 10}}>
                Reduce BTC long leverage now
              </div>
              <div style={{fontSize: 24, color: green, lineHeight: 1.4}}>
                Why: Risk level is 75% (high).
              </div>
            </div>

            <div style={{display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 14}}>
              <MiniMetric label="Wallets" value="2" />
              <MiniMetric label="Main move" value="1" color={accent} />
              <MiniMetric label="Yield wallet" value="0x705f" color={green} />
              <MiniMetric label="Risk wallet" value="0x88ca" color={red} />
            </div>
          </Panel>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const SimpleRisk = () => {
  const frame = useCurrentFrame();

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "84px 90px", justifyContent: "center"}}>
        <div style={{display: "flex", flexDirection: "column", gap: 24}}>
          <div style={fadeUp(frame, 0, 14)}>
            <Kicker>Plain-English risk</Kicker>
          </div>
          <div
            style={{
              ...fadeUp(frame, 6, 16),
              fontSize: 76,
              lineHeight: 1,
              fontWeight: 800,
              letterSpacing: -1.8,
              maxWidth: 1160,
            }}
          >
            Do not lead with protocol jargon.
          </div>

          <div style={{display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16}}>
            <RiskBox label="You borrowed" value="6,000 fxUSD" color={yellow} />
            <RiskBox label="You locked" value="0.1184 WBTC" color={accent2} />
            <RiskBox label="Risk level" value="75% (high)" color={red} />
            <RiskBox label="Next move" value="Reduce leverage" color={green} />
          </div>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const Preview = () => {
  const frame = useCurrentFrame();

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "86px 90px", justifyContent: "center"}}>
        <div style={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24}}>
          <Panel style={{padding: 30}}>
            <div style={{fontSize: 18, color: muted, marginBottom: 14}}>Execution rule</div>
            <div style={{fontSize: 62, lineHeight: 0.98, fontWeight: 800, letterSpacing: -1.6}}>
              Portfolio first.
              <br />
              Single wallet second.
            </div>
            <div style={{fontSize: 26, color: muted, lineHeight: 1.42, marginTop: 18}}>
              Portfolio view is for understanding. Single-wallet view is where preview and execution stay clear.
            </div>
          </Panel>

          <Panel style={{padding: 30, ...fadeUp(frame, 8, 16)}}>
            <div style={{fontSize: 18, color: muted, marginBottom: 16}}>Safe preview</div>
            <div style={{display: "flex", flexDirection: "column", gap: 16}}>
              <PreviewRow label="Action" value="deploy_idle_fxusd" />
              <PreviewRow label="Route" value="fxSAVE" color={accent} />
              <PreviewRow label="Readiness" value="preview only" color={yellow} />
              <PreviewRow label="Safety" value="review before action" color={green} />
            </div>
          </Panel>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const Close = () => {
  const frame = useCurrentFrame();
  const grow = scaleIn(frame, 0);

  return (
    <FrameShell>
      <AbsoluteFill style={{padding: "90px 96px", justifyContent: "center"}}>
        <div style={{display: "flex", flexDirection: "column", gap: 24}}>
          <div style={fadeUp(frame, 0, 14)}>
            <Kicker>FX Agent</Kicker>
          </div>
          <div
            style={{
              ...fadeUp(frame, 6, 16),
              fontSize: 92,
              lineHeight: 0.98,
              fontWeight: 800,
              letterSpacing: -2.3,
              maxWidth: 1220,
            }}
          >
            Read the portfolio.
            <br />
            Give the next move.
          </div>
          <Panel
            style={{
              padding: "28px 30px",
              background: "linear-gradient(135deg, rgba(83,168,255,0.18) 0%, rgba(83,168,255,0.08) 100%)",
              borderColor: "rgba(83,168,255,0.34)",
              transform: `scale(${0.96 + grow * 0.04})`,
              maxWidth: 1120,
            }}
          >
            <div style={{fontSize: 36, lineHeight: 1.24, color: text}}>
              Multi-wallet clarity. Plain-English risk. One main move.
            </div>
          </Panel>
        </div>
      </AbsoluteFill>
    </FrameShell>
  );
};

const MiniMetric: React.FC<{label: string; value: string; color?: string}> = ({
  label,
  value,
  color = text,
}) => (
  <div
    style={{
      padding: "16px 18px",
      borderRadius: 20,
      border: `1px solid ${border}`,
      background: "rgba(255,255,255,0.03)",
      display: "flex",
      flexDirection: "column",
      gap: 8,
    }}
  >
    <div style={{fontSize: 15, color: muted}}>{label}</div>
    <div style={{fontSize: 28, fontWeight: 700, color}}>{value}</div>
  </div>
);

const RiskBox: React.FC<{label: string; value: string; color: string}> = ({
  label,
  value,
  color,
}) => (
  <Panel style={{padding: 24}}>
    <div style={{fontSize: 18, color: muted, marginBottom: 10}}>{label}</div>
    <div style={{fontSize: 36, lineHeight: 1.1, fontWeight: 800, color}}>{value}</div>
  </Panel>
);

const PreviewRow: React.FC<{label: string; value: string; color?: string}> = ({
  label,
  value,
  color = text,
}) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      paddingBottom: 12,
      borderBottom: `1px solid rgba(255,255,255,0.08)`,
      gap: 16,
    }}
  >
    <div style={{fontSize: 18, color: muted}}>{label}</div>
    <div style={{fontSize: 28, fontWeight: 700, color, textAlign: "right"}}>{value}</div>
  </div>
);

export const FXAgentLaunchTeaser: React.FC = () => {
  return (
    <>
      <Sequence from={0} durationInFrames={105}>
        <Hero />
      </Sequence>
      <Sequence from={105} durationInFrames={105}>
        <Problem />
      </Sequence>
      <Sequence from={210} durationInFrames={90}>
        <Solution />
      </Sequence>
      <Sequence from={300} durationInFrames={120}>
        <WalletDemo />
      </Sequence>
      <Sequence from={420} durationInFrames={120}>
        <PortfolioDemo />
      </Sequence>
      <Sequence from={540} durationInFrames={90}>
        <SimpleRisk />
      </Sequence>
      <Sequence from={630} durationInFrames={90}>
        <Preview />
      </Sequence>
      <Sequence from={720} durationInFrames={90}>
        <Close />
      </Sequence>
    </>
  );
};
