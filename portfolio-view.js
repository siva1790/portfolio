(() => {
  const root = document.documentElement;
  const phoneViewport = matchMedia("(max-width: 599px), (max-width: 959px) and (max-height: 479px)");
  const projects = new Set([
    "gallery", "travel-portal", "deloitte-modernization", "chandra",
    "knotty-little-loops", "palette-studio"
  ]);
  const portfolioView = {
    get phone() {
      return phoneViewport.matches || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600);
    },
    projects,
    onChange(callback) {
      phoneViewport.addEventListener("change", callback);
    }
  };
  window.PortfolioView = portfolioView;

  function updateView() {
    const { phone } = portfolioView;
    root.toggleAttribute("data-phone", phone);
    const { search, hash } = location;
    if (root.dataset.portfolioEntry === "home") {
      const page = phone || hash ? "plain.html" : "3d/index.html";
      location.replace(page + search + hash);
    }
    if (root.dataset.portfolioEntry === "studio" && phone) {
      const anchor = hash.slice(1);
      let destination = "";
      if (projects.has(anchor)) destination = "#project-" + anchor;
      else if (anchor === "leadership") destination = "#principles-title";
      else if (anchor === "credentials") destination = "#resume";
      else if (["writing", "about", "resume", "contact", "main"].includes(anchor)) destination = hash;
      location.replace("../plain.html" + search + destination);
    }
  }

  updateView();
  portfolioView.onChange(updateView);
})();
