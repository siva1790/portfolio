(() => {
  const navigation = document.querySelector(".project-navigation");
  const params = new URLSearchParams(location.search);
  const portfolioView = window.PortfolioView;
  const origin = params.get("project");
  const project = portfolioView.projects.has(origin) ? origin : navigation.dataset.project;

  function updateNavigation() {
    const isStudio = !portfolioView.phone && params.get("view") === "3d";
    const home = isStudio ? "3d/index.html" : "plain.html";
    const work = home + (isStudio ? "#gallery" : "#featured-work");
    const back = home + (isStudio ? "#" : "#project-") + project;
    const label = isStudio ? "3D view" : "Plain view";

    document.querySelectorAll("[data-project-view]").forEach(element => {
      element.textContent = label;
    });
    document.querySelector("[data-project-home]").href = home;
    document.querySelector("[data-project-work]").href = work;
    document.querySelectorAll("[data-project-back]").forEach(link => {
      link.href = back;
    });

    document.querySelectorAll("[data-project-next]").forEach(link => {
      const next = new URL(link.href);
      next.searchParams.set("view", isStudio ? "3d" : "plain");
      next.searchParams.set("project", project);
      link.href = next.href;
    });
  }

  updateNavigation();
  portfolioView.onChange(updateNavigation);
})();
