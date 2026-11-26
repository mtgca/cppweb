/* Small celebration effect when an exercise passes. */

function confetti(anchor) {
  const r = anchor.getBoundingClientRect();
  const colors = ["#3b82f6", "#8b5cf6", "#f59e0b", "#10b981", "#ec4899", "#3355e0"];
  for (let i = 0; i < 36; i++) {
    const d = document.createElement("i");
    Object.assign(d.style, {
      position: "fixed", left: r.left + r.width / 2 + "px", top: r.top + 30 + "px", width: "8px", height: "12px",
      background: colors[i % colors.length], borderRadius: "2px", zIndex: 999, pointerEvents: "none",
    });
    document.body.appendChild(d);
    const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 200;
    d.animate([
      { transform: "translate(0,0) rotate(0)", opacity: 1 },
      { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v + 180}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.2,.6,.4,1)" }).onfinish = () => d.remove();
  }
}

export { confetti };
