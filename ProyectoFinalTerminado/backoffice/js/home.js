document.addEventListener("DOMContentLoaded", function () {
  const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";

  let projects = [];

  const projectsList = document.getElementById("projectsList");
  const projectModal = document.getElementById("projectModal");
  const modalTitle = document.getElementById("modalTitle");
  const projectForm = document.getElementById("projectForm");
  const projectIdInput = document.getElementById("projectId");
  const projectTitleInput = document.getElementById("projectTitle");
  const projectDescriptionInput = document.getElementById("projectDescription");
  const projectTechInput = document.getElementById("projectTech");   // tecnologías
  const projectRepoInput = document.getElementById("projectRepo");   // repositorio
  const projectImageInput = document.getElementById("projectImage"); // imagen/portada
  const openModalBtn = document.getElementById("openModal");
  const closeModalBtn = document.getElementById("closeModal");
  const refreshBtn = document.getElementById("refreshProjects");

  let editingId = null;

  // ================= Helpers de autenticación =================
  function getToken() {
    const token = localStorage.getItem("authToken");
    if (!token) {
      alert("Tu sesión ha expirado. Vuelve a iniciar sesión.");
      window.location.href = "login.html";
    }
    return token;
  }

  function handleUnauthorized(status) {
    if (status === 401) {
      alert("Tu sesión ya no es válida. Vuelve a iniciar sesión.");
      localStorage.removeItem("authToken");
      localStorage.removeItem("userId");
      window.location.href = "login.html";
      return true;
    }
    return false;
  }

  // ================= GET /projects -> cargar proyectos =================
  async function loadProjects() {
    if (!projectsList) return;

    projectsList.innerHTML =
      "<p class='no-projects'>Cargando proyectos...</p>";

    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/projects`, {
        headers: {
          "auth-token": token,
        },
      });

      if (handleUnauthorized(res.status)) return;

      const data = await res.json();
      console.log("Proyectos desde la API:", data);

      if (!res.ok) {
        alert(data.message || "Error al obtener proyectos.");
        projects = [];
      } else {
        // Adaptar campos que me interesan del backend
        projects = data.map(function (p) {
          const imageUrl =
            (Array.isArray(p.images) && p.images.length > 0 && p.images[0]) ||
            p.image ||
            "";

          return {
            id: p._id,
            title: p.title,
            description: p.description || "",
            technologies: p.technologies || [],
            repository: p.repository || "",
            image: imageUrl,           // portada para mostrar
          };
        });
      }
    } catch (error) {
      console.error("Error al cargar proyectos:", error);
      alert("No se pudieron cargar los proyectos.");
      projects = [];
    }

    renderProjects();
  }

  // ================= Pintar tarjetas en el Home =================
  function renderProjects() {
    if (!projectsList) return;

    projectsList.innerHTML = "";

    if (!projects || projects.length === 0) {
      const msg = document.createElement("p");
      msg.className = "no-projects";
      msg.textContent = "No hay proyectos registrados por el momento.";
      projectsList.appendChild(msg);
      return;
    }

    projects.forEach(function (project) {
      const card = document.createElement("article");
      card.className = "project-card";

      const techText = Array.isArray(project.technologies)
        ? project.technologies.join(", ")
        : project.technologies || "";

      card.innerHTML = `
        ${
          project.image
            ? `<div class="project-image-wrap">
                 <img src="${project.image}" alt="Vista previa de ${project.title}" class="project-image">
               </div>`
            : ""
        }

        <h3>${project.title}</h3>
        <small>ID proyecto: ${project.id}</small>
        <p>${project.description}</p>

        ${
          techText
            ? `<p class="project-extra">
                 <strong>Tecnologías:</strong> ${techText}
               </p>`
            : ""
        }

        ${
          project.repository
            ? `<p class="project-extra">
                 <a href="${project.repository}" target="_blank" rel="noopener noreferrer">
                   Ver repositorio
                 </a>
               </p>`
            : ""
        }

        <div class="project-actions">
          <button class="btn-edit" data-id="${project.id}">Editar</button>
          <button class="btn-delete" data-id="${project.id}">Eliminar</button>
        </div>
      `;

      projectsList.appendChild(card);
    });

    const editButtons = document.querySelectorAll(".btn-edit");
    const deleteButtons = document.querySelectorAll(".btn-delete");

    editButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-id");
        openEditModal(id);
      });
    });

    deleteButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-id");
        deleteProject(id);
      });
    });
  }

  // ================= MODAL: NUEVO / EDITAR =================
  function openNewModal() {
    editingId = null;
    if (!projectModal) return;

    modalTitle.textContent = "Nuevo proyecto";
    projectIdInput.value = "";
    projectTitleInput.value = "";
    projectDescriptionInput.value = "";
    projectTechInput.value = "";
    projectRepoInput.value = "";
    projectImageInput.value = "";
    projectModal.classList.remove("hidden");
  }

  async function openEditModal(id) {
    editingId = id;
    modalTitle.textContent = "Editar proyecto";

    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/projects/${id}`, {
        headers: {
          "auth-token": token,
        },
      });

      if (handleUnauthorized(res.status)) return;

      const data = await res.json();
      console.log("Proyecto individual:", data);

      if (!res.ok) {
        alert(data.message || "No se pudo cargar el proyecto.");
        return;
      }

      projectIdInput.value = data._id;
      projectTitleInput.value = data.title || "";
      projectDescriptionInput.value = data.description || "";

      // Cargo las tecnologías como cadena separada por comas
      if (Array.isArray(data.technologies)) {
        projectTechInput.value = data.technologies.join(", ");
      } else {
        projectTechInput.value = data.technologies || "";
      }

      projectRepoInput.value = data.repository || "";

      const imageUrl =
        (Array.isArray(data.images) && data.images.length > 0 && data.images[0]) ||
        data.image ||
        "";

      projectImageInput.value = imageUrl;

      projectModal.classList.remove("hidden");
    } catch (error) {
      console.error("Error al obtener proyecto:", error);
      alert("Ocurrió un error al cargar el proyecto.");
    }
  }

  function closeModal() {
    if (!projectModal) return;
    projectModal.classList.add("hidden");
  }

  // ================= Guardar (submit del modal) =================
  async function handleSaveProject(e) {
    e.preventDefault();

    const title = projectTitleInput.value.trim();
    const description = projectDescriptionInput.value.trim();
    const tech = projectTechInput.value.trim();
    const repo = projectRepoInput.value.trim();
    const image = projectImageInput.value.trim();

    if (!title || !description) {
      alert("Por favor llena al menos título y descripción del proyecto.");
      return;
    }

    const formData = { title, description, tech, repo, image };

    try {
      if (editingId) {
        await updateProject(editingId, formData);
        alert("Proyecto actualizado correctamente.");
      } else {
        await createProject(formData);
        alert("Proyecto creado correctamente.");
      }

      closeModal();
      await loadProjects();
    } catch (error) {
      console.error("Error al guardar proyecto:", error);
      alert("Ocurrió un error al guardar el proyecto.");
    }
  }

  // ================= POST /projects -> crear proyecto =================
  async function createProject({ title, description, tech, repo, image }) {
    const token = getToken();

    const body = {
      title: title,
      description: description,
    };

    if (tech) {
      body.technologies = tech
        .split(",")
        .map(function (t) {
          return t.trim();
        })
        .filter(function (t) {
          return t.length > 0;
        });
    }

    if (repo) {
      body.repository = repo;
    }

    if (image) {
      body.images = [image];
    }

    const res = await fetch(`${API_BASE}/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "auth-token": token,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    console.log("Respuesta createProject:", data);

    if (handleUnauthorized(res.status)) return;

    if (!res.ok) {
      console.error("Error al crear proyecto:", data);
      throw new Error(data.message || "Error al crear proyecto.");
    }

    return data;
  }

  // ================= PUT /projects/:id -> actualizar proyecto =================
  async function updateProject(id, { title, description, tech, repo, image }) {
    const token = getToken();

    const updates = {};

    if (title) updates.title = title;
    if (description) updates.description = description;

    if (tech) {
      updates.technologies = tech
        .split(",")
        .map(function (t) {
          return t.trim();
        })
        .filter(function (t) {
          return t.length > 0;
        });
    }

    if (repo) {
      updates.repository = repo;
    }

    if (image) {
      updates.images = [image];
    }

    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "auth-token": token,
      },
      body: JSON.stringify(updates),
    });

    const data = await res.json();
    console.log("Respuesta updateProject:", data);

    if (handleUnauthorized(res.status)) return;

    if (!res.ok) {
      console.error("Error al actualizar proyecto:", data);
      throw new Error(data.message || "Error al actualizar proyecto.");
    }

    return data;
  }

  // ================= DELETE /projects/:id -> eliminar proyecto =================
  async function deleteProject(id) {
    const confirmDelete = confirm(
      "¿Seguro que quieres eliminar este proyecto?"
    );
    if (!confirmDelete) return;

    try {
      const token = getToken();

      const res = await fetch(`${API_BASE}/projects/${id}`, {
        method: "DELETE",
        headers: {
          "auth-token": token,
        },
      });

      const data = await res.json();
      console.log("Respuesta deleteProject:", data);

      if (handleUnauthorized(res.status)) return;

      if (!res.ok) {
        console.error("Error al eliminar proyecto:", data);
        alert(data.message || "No se pudo eliminar el proyecto.");
        return;
      }

      alert("Proyecto eliminado correctamente.");
      await loadProjects();
    } catch (error) {
      console.error("Error al eliminar proyecto:", error);
      alert("Ocurrió un error al eliminar el proyecto.");
    }
  }

  // ================= Eventos =================
  if (openModalBtn) {
    openModalBtn.addEventListener("click", openNewModal);
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", closeModal);
  }

  if (projectForm) {
    projectForm.addEventListener("submit", handleSaveProject);
  }

  if (projectModal) {
    projectModal.addEventListener("click", function (e) {
      if (e.target === projectModal) {
        closeModal();
      }
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      loadProjects();
    });
  }

  // Carga inicial
  loadProjects();
});
