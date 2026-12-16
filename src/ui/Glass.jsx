import { LiquidGlassCard } from "@ogtirth/liquid-glass-oss";

const material = {
  refraction: 0.38,
  chromatic: 0.025,
  tintColor: [0.91, 0.97, 1],
  tintStrength: 0.18,
};

export function GlassCard({ className = "", children, ...props }) {
  return (
    <LiquidGlassCard
      className={`glass-card ${className}`.trim()}
      variant="dark"
      settings={material}
      {...props}
    >
      {children}
    </LiquidGlassCard>
  );
}

export function GlassButton({ className = "", children, ...props }) {
  return <button className={`glass-button ${className}`.trim()} {...props}>{children}</button>;
}

export function GlassInput({ className = "", ...props }) {
  return <input className={`glass-input ${className}`.trim()} {...props} />;
}

export function GlassCheckbox({ className = "", ...props }) {
  return <input type="checkbox" className={`glass-checkbox ${className}`.trim()} {...props} />;
}
