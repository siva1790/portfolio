(() => {
  const navigation = document.querySelector(".project-navigation");
  const params = new URLSearchParams(location.search);
  const projects = new Set([
    "gallery", "travel-portal", "deloitte-modernization", "chandra",
    "knotty-little-loops", "palette-studio"
  ]);
  const view = params.get("view") === "3d" ? "3d" : "plain";
  const origin = params.get("project");
  const project = projects.has(origin) ? origin : navigation.dataset.project;
  const isStudio = view === "3d";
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
    next.searchParams.set("view", view);
    next.searchParams.set("project", project);
    link.href = next.href;
  });
})();
