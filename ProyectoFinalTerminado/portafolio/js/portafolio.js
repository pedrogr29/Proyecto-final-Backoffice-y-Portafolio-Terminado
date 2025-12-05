const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";
const ITSON_ID = "252455";

document.addEventListener("DOMContentLoaded", function () {
  const projectsContainer = document.getElementById("projectsContainer");
  const reloadBtn = document.getElementById("reloadProjects");

  if (!projectsContainer) {
    console.warn("No encontré el contenedor con id='projectsContainer'");
    return;
  }

  // Helper para mostrar mensajes en el grid
  function renderMessage(text, className) {
    projectsContainer.innerHTML = "";
    const p = document.createElement("p");
    p.textContent = text;
    if (className) {
      p.className = className;
    }
    projectsContainer.appendChild(p);
  }

  // Crea la tarjeta HTML de un proyecto:
  // - imagen
  // - descripción
  // - tecnologías
  // - enlaces a repo / demo
  function createProjectCard(project) {
    const card = document.createElement("article");
    card.className = "project-card";

    // Título y descripción
    const title = project.title || project.name || "Proyecto sin título";
    const description =
      project.description || "Este proyecto no tiene descripción.";

    // Tecnologías: puede venir como string o como arreglo
    const rawTech =
      project.technologies ||
      project.techStack ||
      project.stack ||
      "";

    const techText = Array.isArray(rawTech)
      ? rawTech.join(", ")
      : rawTech;

    // Imagen / portada: toma la primera si es arreglo
    let imageUrl = "";
    if (Array.isArray(project.images) && project.images.length > 0) {
      imageUrl = project.images[0];
    } else if (typeof project.image === "string") {
      imageUrl = project.image;
    }

    // Repositorio y demo
    const repoUrl =
      project.repository ||
      project.repoUrl ||
      project.githubUrl ||
      "";

    const demoUrl = project.demoUrl || project.url || "";

    card.innerHTML = `
      ${
        imageUrl
          ? `<div class="project-image">
               <img src="${imageUrl}" alt="Vista previa de ${title}">
             </div>`
          : ""
      }

      <h3>${title}</h3>
      <small>ID proyecto: ${project.id || project._id || "N/A"}</small>

      <p>${description}</p>

      ${
        techText
          ? `<div class="project-meta">
               <span class="project-tech"><strong>Tecnologías:</strong> ${techText}</span>
             </div>`
          : ""
      }

      <div class="project-links">
        ${
          repoUrl
            ? `<a class="project-link-btn" href="${repoUrl}" target="_blank" rel="noopener noreferrer">
                 Repositorio
               </a>`
            : ""
        }
        ${
          demoUrl
            ? `<a class="project-link-btn" href="${demoUrl}" target="_blank" rel="noopener noreferrer">
                 Demo
               </a>`
            : ""
        }
      </div>
    `;

    return card;
  }

  // Llamada a la API pública
  async function loadPublicProjects() {
    renderMessage("Cargando proyectos...", "loading-msg");

    try {
      const res = await fetch(`${API_BASE}/publicProjects/${ITSON_ID}`);
      const data = await res.json();

      console.log("Respuesta publicProjects:", data);

      if (!res.ok) {
        throw new Error(data.message || "Error al obtener proyectos públicos.");
      }

      let projects = [];

      if (Array.isArray(data)) {
        projects = data;
      } else if (Array.isArray(data.projects)) {
        projects = data.projects;
      } else if (Array.isArray(data.data)) {
        projects = data.data;
      } else {
        console.warn("Formato de respuesta no esperado, se intenta adaptar.");
        projects = data.projects || data.data || [];
      }

      projectsContainer.innerHTML = "";

      if (!projects || projects.length === 0) {
        renderMessage(
          "No hay proyectos públicos registrados con tu ID.",
          "no-projects"
        );
        return;
      }

      projects.forEach(function (project) {
        const card = createProjectCard(project);
        projectsContainer.appendChild(card);
      });
    } catch (error) {
      console.error("Error al cargar proyectos públicos:", error);
      renderMessage(
        "Ocurrió un error al cargar los proyectos. Intenta nuevamente.",
        "error-msg"
      );
    }
  }

  // Eventos
  if (reloadBtn) {
    reloadBtn.addEventListener("click", function () {
      loadPublicProjects();
    });
  }

  // Carga inicial
  loadPublicProjects();
});
