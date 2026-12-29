"use client";

import { Bot, Compass, Cpu, Gauge, Lock, RotateCcw, Sliders } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Badge,
  Button,
  GlassPanel,
  SegmentedTabs,
  Skeleton,
} from "@/components/ui/primitives";
import { useWorkspaceSession } from "@/lib/use-workspace-session";

type RoboticsTab = "overview" | "fundamentals" | "simulation" | "profiles";

const HARDWARE_BLUEPRINTS = [
  {
    name: "Autonomous Obstacle-Avoiding Rover",
    firmwareVer: "v2.4.1-rtos",
    mcu: "STM32H7 + Time-of-Flight LiDAR Array",
    controlLoop: "200 Hz Extended Kalman Filter + Pure Pursuit",
    description:
      "Differential-drive mobile chassis integrating multi-zone ultrasonic/ToF rangefinders and deterministic emergency stop interlocks.",
  },
  {
    name: "2-DOF Planar Precision Servo Manipulator",
    firmwareVer: "v1.8.0-foc",
    mcu: "ESP32-S3 + Magnetic Absolute Encoders",
    controlLoop: "500 Hz Cascaded PID Position/Velocity Loop",
    description:
      "Desktop research manipulator arm demonstrating planar forward/inverse kinematics, trajectory smoothing, and torque limiting.",
  },
] as const;

export default function RoboticsWorkspacePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-96 w-full" />
        </main>
      }
    >
      <RoboticsWorkspaceContent />
    </Suspense>
  );
}

function RoboticsWorkspaceContent() {
  const searchParams = useSearchParams();
  const { profile, setProfile, loading, error, reloadSession } = useWorkspaceSession();

  const [activeTab, setActiveTab] = useState<RoboticsTab>("overview");

  // Interactive 2-DOF Planar Arm Kinematics Simulator State
  const [theta1Deg, setTheta1Deg] = useState<number>(42);
  const [theta2Deg, setTheta2Deg] = useState<number>(-35);
  const [link1Mm, setLink1Mm] = useState<number>(110);
  const [link2Mm, setLink2Mm] = useState<number>(85);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (
      tab === "overview" ||
      tab === "fundamentals" ||
      tab === "simulation" ||
      tab === "profiles"
    ) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const kinematics = useMemo(() => {
    const rad1 = (theta1Deg * Math.PI) / 180;
    const rad12 = ((theta1Deg + theta2Deg) * Math.PI) / 180;

    const elbowX = link1Mm * Math.cos(rad1);
    const elbowY = link1Mm * Math.sin(rad1);

    const endX = elbowX + link2Mm * Math.cos(rad12);
    const endY = elbowY + link2Mm * Math.sin(rad12);
    const reach = Math.hypot(endX, endY);

    return {
      elbowX,
      elbowY,
      endX,
      endY,
      reach,
      globalAngleDeg: theta1Deg + theta2Deg,
    };
  }, [link1Mm, link2Mm, theta1Deg, theta2Deg]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <GlassPanel elevated>
          <h1 className="font-display text-lg font-bold text-ink-primary">
            Robotics Workspace Error
          </h1>
          <p className="mt-2 text-xs text-ink-secondary">{error ?? "Session unavailable."}</p>
          <div className="mt-5 flex items-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => void reloadSession()}>
              Retry
            </Button>
            <Link href="/login" className="ss-btn-primary px-4 py-2 text-xs">
              Sign In
            </Link>
            <ThemeToggle compact />
          </div>
        </GlassPanel>
      </main>
    );
  }

  const isEntitled = profile.entitledModules.includes("robotics");

  // SVG Coordinate transform (Origin at x=160, y=195)
  const originX = 160;
  const originY = 195;
  const scale = 0.65;
  const svgElbowX = originX + kinematics.elbowX * scale;
  const svgElbowY = originY - kinematics.elbowY * scale;
  const svgEndX = originX + kinematics.endX * scale;
  const svgEndY = originY - kinematics.endY * scale;

  return (
    <AppShell
      profile={profile}
      onProfileRefreshed={setProfile}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Robotics" },
      ]}
    >
      {!isEntitled ? (
        <section data-testid="robotics-entitlement-locked" className="mx-auto my-8 max-w-2xl">
          <GlassPanel elevated className="p-7 sm:p-8">
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300">
                <Lock aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <Badge tone="warning">HTTP 403 Boundary • MODULE_NOT_ENTITLED</Badge>
                <h1 className="mt-1.5 font-display text-xl font-extrabold text-ink-primary">
                  Robotics &amp; Control Module Not Entitled
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
              Tenant <strong className="text-ink-primary">{profile.tenant.name}</strong> (
              <code className="font-mono">{profile.tenant.slug}</code>) does not currently hold an
              active <code className="font-mono">robotics</code> entitlement for account{" "}
              <code className="font-mono">{profile.email}</code>.
            </p>

            <div className="mt-5 rounded-2xl border border-border-subtle bg-surface-muted/70 p-4 font-mono text-xs text-ink-secondary dark:bg-[#071426]">
              <div>
                Active Entitlements:{" "}
                <span className="font-semibold text-emerald-600 dark:text-emerald-300">
                  {profile.entitledModules.join(", ") || "none"}
                </span>
              </div>
              <div className="mt-1">
                Required Entitlement: <span className="text-amber-500">robotics</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard" className="ss-btn-primary px-5 py-2.5 text-xs">
                Return to Workspace Dashboard
              </Link>
              <Link href="/dashboard/settings" className="ss-btn-secondary px-5 py-2.5 text-xs">
                Inspect Account Entitlements
              </Link>
            </div>
          </GlassPanel>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Robotics Header */}
          <GlassPanel className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="robotics" dot>
                  Schema: robotics • RoboticsFacade Active
                </Badge>
                <span className="font-mono text-xs text-ink-muted">
                  2-DOF Kinematics &amp; Hardware Blueprints
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-primary">
                Robotics, Kinematics &amp; Control Simulation
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-secondary">
                Explore forward kinematics, closed-loop PID control fundamentals, and hardware
                profile architectures isolated inside the <code className="font-mono">robotics</code>{" "}
                bounded context.
              </p>
            </div>

            <SegmentedTabs<RoboticsTab>
              label="Robotics sections"
              activeKey={activeTab}
              onChange={setActiveTab}
              tabs={[
                { key: "overview", label: "All Labs" },
                { key: "simulation", label: "Kinematics Sim" },
                { key: "fundamentals", label: "Fundamentals" },
                { key: "profiles", label: "Hardware Profiles" },
              ]}
            />
          </GlassPanel>

          {/* Interactive 2-DOF Forward Kinematics Simulation */}
          {(activeTab === "overview" || activeTab === "simulation") && (
            <div className="grid gap-6 lg:grid-cols-12">
              <GlassPanel className="lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Badge tone="robotics">Interactive Simulation</Badge>
                    <h2 className="mt-1.5 font-display text-lg font-bold text-ink-primary">
                      2-DOF Planar Manipulator Forward Kinematics
                    </h2>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTheta1Deg(42);
                      setTheta2Deg(-35);
                      setLink1Mm(110);
                      setLink2Mm(85);
                    }}
                    leftIcon={<RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />}
                  >
                    Reset Pose
                  </Button>
                </div>

                {/* Live Kinematic Canvas */}
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-800 bg-[#050E1D] p-4">
                  <svg
                    role="img"
                    aria-label={`2-DOF robotic arm simulation with end effector at X ${kinematics.endX.toFixed(1)} mm, Y ${kinematics.endY.toFixed(1)} mm`}
                    viewBox="0 0 360 235"
                    className="h-64 w-full"
                  >
                    {/* Coordinate Grid */}
                    <defs>
                      <pattern id="roboGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                        <path
                          d="M 24 0 L 0 0 0 24"
                          fill="none"
                          stroke="rgba(148, 163, 184, 0.1)"
                          strokeWidth="1"
                        />
                      </pattern>
                    </defs>
                    <rect width="360" height="235" fill="url(#roboGrid)" />

                    {/* Reachable Workspace Envelope */}
                    <circle
                      cx={originX}
                      cy={originY}
                      r={(link1Mm + link2Mm) * scale}
                      fill="none"
                      stroke="rgba(245, 158, 11, 0.18)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1="24"
                      y1={originY}
                      x2="336"
                      y2={originY}
                      stroke="#334155"
                      strokeWidth="2"
                    />

                    {/* Base Pedestal */}
                    <rect
                      x={originX - 22}
                      y={originY}
                      width="44"
                      height="12"
                      rx="3"
                      fill="#D97706"
                    />

                    {/* Link 1 */}
                    <line
                      x1={originX}
                      y1={originY}
                      x2={svgElbowX}
                      y2={svgElbowY}
                      stroke="#F59E0B"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />

                    {/* Link 2 */}
                    <line
                      x1={svgElbowX}
                      y1={svgElbowY}
                      x2={svgEndX}
                      y2={svgEndY}
                      stroke="#38BDF8"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />

                    {/* Joints & End-Effector */}
                    <circle
                      cx={originX}
                      cy={originY}
                      r="7"
                      fill="#0F172A"
                      stroke="#FBBF24"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={svgElbowX}
                      cy={svgElbowY}
                      r="6"
                      fill="#0F172A"
                      stroke="#FBBF24"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={svgEndX}
                      cy={svgEndY}
                      r="5.5"
                      fill="#00E5FF"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </GlassPanel>

              {/* Controls & Live Telemetry Readout */}
              <GlassPanel className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Sliders aria-hidden="true" className="h-4 w-4 text-amber-500" />
                    <h2 className="font-display text-base font-bold text-ink-primary">
                      Joint Actuators &amp; Link Parameters
                    </h2>
                  </div>

                  <div className="mt-4 space-y-4 text-xs">
                    <div>
                      <div className="flex justify-between font-semibold">
                        <label htmlFor="joint-theta1">Shoulder Joint (θ₁)</label>
                        <span className="font-mono text-amber-500">{theta1Deg}°</span>
                      </div>
                      <input
                        id="joint-theta1"
                        type="range"
                        min={0}
                        max={180}
                        value={theta1Deg}
                        onChange={(e) => setTheta1Deg(Number(e.target.value))}
                        className="mt-1.5 w-full accent-amber-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-semibold">
                        <label htmlFor="joint-theta2">Elbow Joint (θ₂)</label>
                        <span className="font-mono text-accent">{theta2Deg}°</span>
                      </div>
                      <input
                        id="joint-theta2"
                        type="range"
                        min={-135}
                        max={135}
                        value={theta2Deg}
                        onChange={(e) => setTheta2Deg(Number(e.target.value))}
                        className="mt-1.5 w-full accent-cyan-400"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between font-semibold">
                          <label htmlFor="link-l1">Link L₁</label>
                          <span className="font-mono">{link1Mm} mm</span>
                        </div>
                        <input
                          id="link-l1"
                          type="range"
                          min={60}
                          max={140}
                          value={link1Mm}
                          onChange={(e) => setLink1Mm(Number(e.target.value))}
                          className="mt-1.5 w-full accent-amber-500"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between font-semibold">
                          <label htmlFor="link-l2">Link L₂</label>
                          <span className="font-mono">{link2Mm} mm</span>
                        </div>
                        <input
                          id="link-l2"
                          type="range"
                          min={50}
                          max={120}
                          value={link2Mm}
                          onChange={(e) => setLink2Mm(Number(e.target.value))}
                          className="mt-1.5 w-full accent-cyan-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live End-Effector Telemetry */}
                <div className="mt-6 grid grid-cols-2 gap-2.5 rounded-2xl border border-border-subtle bg-surface-muted/70 p-3.5 font-mono text-xs dark:bg-[#071426]">
                  <div>
                    <span className="text-[10px] uppercase text-ink-muted">End-Effector X</span>
                    <div className="mt-0.5 text-sm font-bold text-ink-primary">
                      {kinematics.endX.toFixed(1)} mm
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-ink-muted">End-Effector Y</span>
                    <div className="mt-0.5 text-sm font-bold text-ink-primary">
                      {kinematics.endY.toFixed(1)} mm
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-ink-muted">Radial Reach</span>
                    <div className="mt-0.5 text-sm font-bold text-amber-500">
                      {kinematics.reach.toFixed(1)} mm
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-ink-muted">Tool Pitch</span>
                    <div className="mt-0.5 text-sm font-bold text-accent">
                      {kinematics.globalAngleDeg}°
                    </div>
                  </div>
                </div>
              </GlassPanel>
            </div>
          )}

          {/* Robotics Fundamentals */}
          {(activeTab === "overview" || activeTab === "fundamentals") && (
            <div className="grid gap-5 md:grid-cols-3">
              <GlassPanel interactive>
                <Compass aria-hidden="true" className="h-5 w-5 text-amber-500" />
                <h3 className="mt-3 font-display text-base font-bold text-ink-primary">
                  Spatial Kinematics &amp; Transforms
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Homogeneous transformation matrices, Denavit–Hartenberg parameters, and Jacobian
                  velocity mapping from joint space to Cartesian end-effector trajectories.
                </p>
              </GlassPanel>

              <GlassPanel interactive>
                <Gauge aria-hidden="true" className="h-5 w-5 text-accent" />
                <h3 className="mt-3 font-display text-base font-bold text-ink-primary">
                  Closed-Loop PID &amp; FOC Control
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Proportional-Integral-Derivative tuning, anti-windup clamping, and Field-Oriented
                  Control torque regulation for brushless actuators.
                </p>
              </GlassPanel>

              <GlassPanel interactive>
                <Cpu aria-hidden="true" className="h-5 w-5 text-emerald-500" />
                <h3 className="mt-3 font-display text-base font-bold text-ink-primary">
                  Sensor Fusion &amp; Safety Interlocks
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Complementary and Extended Kalman Filtering across IMU gyroscopes, wheel
                  odometry, and Time-of-Flight obstacle thresholds.
                </p>
              </GlassPanel>
            </div>
          )}

          {/* Hardware Reference Profiles */}
          {(activeTab === "overview" || activeTab === "profiles") && (
            <GlassPanel>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-amber-500">
                    robotics.RobotProfile Reference Blueprints
                  </span>
                  <h2 className="mt-0.5 font-display text-base font-bold text-ink-primary">
                    Reference Hardware &amp; Firmware Specifications
                  </h2>
                </div>
                <Badge tone="robotics">Schema Isolated</Badge>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {HARDWARE_BLUEPRINTS.map((bp) => (
                  <div
                    key={bp.name}
                    className="rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 dark:bg-[#071426]/85"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bot aria-hidden="true" className="h-4 w-4 text-amber-500" />
                        <h3 className="font-display text-sm font-bold text-ink-primary">
                          {bp.name}
                        </h3>
                      </div>
                      <Badge tone="neutral">{bp.firmwareVer}</Badge>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {bp.description}
                    </p>
                    <dl className="mt-3 grid grid-cols-1 gap-1 border-t border-border-subtle pt-2.5 font-mono text-[11px] text-ink-muted">
                      <div>
                        <dt className="inline font-semibold text-ink-secondary">Compute: </dt>
                        <dd className="inline">{bp.mcu}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-ink-secondary">Control: </dt>
                        <dd className="inline">{bp.controlLoop}</dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
            </GlassPanel>
          )}
        </div>
      )}
    </AppShell>
  );
}
