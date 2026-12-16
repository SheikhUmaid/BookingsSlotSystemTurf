const tau = 2 * Math.PI;
const random = Math.random;

// Cache soft powder and branching ice crystals instead of painting gradients per flake.
function sprite(crystal) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 64;
    const g = tile.getContext("2d");
    g.translate(32, 32);
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 32);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.35, crystal ? "#dcf6ff44" : "#ecf9ffcc");
    glow.addColorStop(1, "#bdeaff00");
    g.fillStyle = glow;
    g.fillRect(-32, -32, 64, 64);
    if (crystal) {
        g.strokeStyle = "#eefaff";
        g.lineWidth = 3.4;
        g.lineCap = "round";
        for (let i = 0; i < 6; i++) {
            g.rotate(tau / 6);
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, 29);
            for (const y of [11, 19]) {
                g.moveTo(-6, y + 5);
                g.lineTo(0, y);
                g.lineTo(6, y + 5);
            }
            g.stroke();
        }
    }
    return tile;
}

// Each ledge keeps its own height field in CSS pixels. The lower lip stays
// fixed while deposits build up on the windward surface.
function drift(canvas, width, scale) {
    canvas.width = width * scale;
    canvas.height = 24 * scale;
    const g = canvas.getContext("2d");
    g.scale(scale, scale);
    const phase = random() * tau;
    const compact = canvas.dataset.snow === "compact";
    const base = new Float32Array(width);
    const snow = new Float32Array(width);
    const lip = new Float32Array(width);
    for (let x = 0; x < width; x++) {
        const taper = Math.min(1, x / 12, (width - 1 - x) / 12);
        const wave = 2 * Math.sin(x / 31 + phase) + Math.sin(x / 11) + 0.5 * Math.sin(x / 4 + phase);
        base[x] = 16 - taper * (5 + wave + random() * 0.8) * (compact ? 0.7 : 1);
        lip[x] = 16 + taper * (3 + Math.sin(x / 16 + phase) + 0.8 * Math.cos(x / 6) + random());
    }

    function paint() {
        g.clearRect(0, 0, width, 24);
        const fill = g.createLinearGradient(0, 10, 0, 22);
        fill.addColorStop(0, "#ffffff");
        fill.addColorStop(0.48, "#e3f5ff");
        fill.addColorStop(0.8, "#a4cee7");
        fill.addColorStop(1, "#638ba9");
        g.beginPath();
        for (let x = 0; x < width; x++) g.lineTo(x, base[x] - snow[x]);
        for (let x = width - 1; x >= 0; x--) g.lineTo(x, lip[x]);
        g.fillStyle = fill;
        g.fill();
        g.fillStyle = "#ffffffaa";
        for (let x = 4; x < width - 4; x += 2) {
            g.fillRect(x, base[x] - snow[x] + (x * 13 % 7) * 0.6, 0.8, 0.8);
        }
    }
    paint();
    return {
        width,
        surface: x => base[x] - snow[x],
        settle(x) {
            for (let i = Math.max(3, x - 16); i <= Math.min(width - 4, x + 16); i++) {
                const bump = 1.25 * Math.exp(-((i - x) ** 2) / 72);
                snow[i] = Math.min(base[i] - 1, i / 3, (width - i) / 3, snow[i] + bump);
            }
            paint();
        },
    };
}

export function startSnow(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const root = canvas.parentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const powder = sprite(false);
    const ice = sprite(true);
    const banks = new WeakMap();
    let width, height, scale, frame, previous, time = 0;
    let flakes = [];
    let ledges = [];
    const dust = [];

    function measure() {
        ledges = [];
        for (const node of root.querySelectorAll("[data-snow]")) {
            const rect = node.getBoundingClientRect();
            const size = Math.round(rect.width);
            if (!size) continue;
            let bank = banks.get(node);
            if (bank?.width !== size) {
                bank = drift(node, size, scale);
                banks.set(node, bank);
            }
            if (rect.bottom > 0 && rect.top < height) ledges.push({ bank, rect });
        }
    }

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        scale = Math.min(devicePixelRatio, 2);
        canvas.width = width * scale;
        canvas.height = height * scale;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        measure();
        const count = Math.min(190, 42 + width * height / 7200);
        flakes = Array.from({ length: count }, (_, i) => {
            const depth = random();
            const crystal = i % 13 === 0;
            return {
                x: random() * width, y: random() * height, phase: random() * tau,
                speed: 20 + depth * 62 + random() * 14,
                depth, crystal, size: crystal ? 8 + depth * 8 : 2 + depth ** 3 * 10,
                alpha: crystal ? 0.72 : depth > 0.9 ? 0.32 : 0.28 + depth * 0.58,
            };
        });
        restart();
    }

    function land(f, lastY) {
        for (const { bank, rect } of ledges) {
            const x = Math.floor(f.x - rect.left);
            if (x < 4 || x >= bank.width - 4) continue;
            const y = rect.top + bank.surface(x);
            if (lastY > y || f.y < y) continue;
            bank.settle(x);
            for (let i = 0; i < 4; i++) {
                dust.push({ x: f.x, y, vx: random() * 38 - 19, vy: -12 - random() * 18, age: 0 });
            }
            return true;
        }
        return false;
    }

    function draw(now) {
        const dt = motion.matches ? 0 : Math.min((now - previous) / 1000, 0.05);
        previous = now;
        time += dt;
        ctx.clearRect(0, 0, width, height);
        const wind = 8 + 17 * Math.sin(time * 0.54) + 7 * Math.sin(time * 1.23);
        for (const f of flakes) {
            const lastY = f.y;
            const sway = Math.sin(time * 1.6 + f.phase);
            f.y += f.speed * dt;
            f.x += (wind * (0.4 + f.depth) + 13 * sway) * dt;
            if (f.x > width + 10) f.x = -10;
            if (f.x < -10) f.x = width + 10;
            if (f.y > height + 10 || (dt && f.depth < 0.68 && land(f, lastY))) {
                f.y = -10;
                f.x = random() * width;
            }
            ctx.globalAlpha = f.alpha * (0.85 + 0.15 * sway);
            const r = f.size / 2;
            if (f.crystal) {
                ctx.save();
                ctx.translate(f.x, f.y);
                ctx.rotate(f.phase + time * (f.depth - 0.4));
                ctx.scale(0.78 + sway * 0.22, 1);
                ctx.drawImage(ice, -r, -r, f.size, f.size);
                ctx.restore();
            } else {
                ctx.drawImage(powder, f.x - r, f.y - r, f.size, f.size);
            }
        }
        for (let i = dust.length - 1; i >= 0; i--) {
            const p = dust[i];
            p.age += dt;
            if (p.age >= 0.32) {
                dust.splice(i, 1);
                continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 110 * dt;
            ctx.globalAlpha = 1 - p.age / 0.32;
            ctx.drawImage(powder, p.x, p.y, 3, 3);
        }
        if (!motion.matches) frame = requestAnimationFrame(draw);
    }

    function restart() {
        cancelAnimationFrame(frame);
        dust.length = 0;
        previous = performance.now();
        if (!document.hidden) draw(previous);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(root);
    const mutations = new MutationObserver(measure);
    mutations.observe(root, { childList: true, subtree: true });
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", measure, { passive: true, capture: true });
    document.addEventListener("visibilitychange", restart);
    motion.addEventListener("change", restart);
    resize();
    return () => {
        observer.disconnect();
        mutations.disconnect();
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        window.removeEventListener("scroll", measure, true);
        document.removeEventListener("visibilitychange", restart);
        motion.removeEventListener("change", restart);
    };
}
