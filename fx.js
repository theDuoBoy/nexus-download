// Fade-and-rise as things scroll into view. Without JS or with animations off, everything just shows.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: .15 });
  document.querySelectorAll(".section-head, .steps li, .split > div, .rules div, .reel video, .closer .wrap, main > section h2 + p").forEach(el => {
    el.classList.add("reveal");
    el.style.setProperty("--d", [...el.parentElement.children].indexOf(el) % 4 * .1 + "s");
    io.observe(el);
  });
}
