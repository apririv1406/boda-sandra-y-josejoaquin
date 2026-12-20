(() => {
  const $ = selector => document.querySelector(selector);
  const loginView = $("#login-view");
  const dashboard = $("#dashboard");
  const list = $("#rsvp-list");
  const dialog = $("#edit-dialog");
  let token = sessionStorage.getItem("wedding_admin_token") || "";
  let responses = [];

  async function api(path, options = {}) {
    const headers = { "content-type": "application/json", ...(options.headers || {}) };
    if (token) headers.authorization = "Bearer " + token;
    const response = await fetch("/api/" + path, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      logout();
      throw new Error(data.error || "La sesión ha caducado.");
    }
    if (!response.ok) throw new Error(data.error || "No se ha podido completar la operación.");
    return data;
  }

  function showDashboard() {
    loginView.hidden = true;
    dashboard.hidden = false;
  }

  function logout() {
    token = "";
    sessionStorage.removeItem("wedding_admin_token");
    dashboard.hidden = true;
    loginView.hidden = false;
  }

  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function dateLabel(value) {
    if (!value) return "—";
    const date = new Date(value.replace(" ", "T") + "Z");
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

  function render() {
    const filter = $("#filter-select").value;
    const query = $("#search-input").value.trim().toLocaleLowerCase("es");
    const dietaryFilter = $("#dietary-filter").value;
    const visible = responses.filter(item => {
      const hasDietary = Boolean(String(item.dietary || "").trim());
      return (filter === "all" || item.attendance === filter)
        && (dietaryFilter === "all" || (dietaryFilter === "yes" ? hasDietary : !hasDietary))
        && item.guest_name.toLocaleLowerCase("es").includes(query);
    });
    const yes = responses.filter(item => item.attendance === "yes");
    const no = responses.filter(item => item.attendance === "no");
    const adults = yes.reduce((sum, item) => sum + Number(item.adults_count ?? item.party_size ?? 0), 0);
    const children = yes.reduce((sum, item) => sum + Number(item.children_count || 0), 0);
    $("#total-count").textContent = responses.length;
    $("#yes-count").textContent = adults + children;
    $("#no-count").textContent = no.length;
    $("#people-count").textContent = adults + (adults === 1 ? " adulto" : " adultos");
    $("#people-breakdown").textContent = children + (children === 1 ? " niño" : " niños");
    if (!visible.length) {
      list.innerHTML = '<tr><td colspan="8" class="empty-state">No hay respuestas que coincidan.</td></tr>';
      return;
    }
    list.innerHTML = visible.map(item => `
      <tr class="${String(item.dietary || "").trim() ? "has-dietary" : ""}">
        <td><strong>${safeText(item.guest_name)}</strong></td>
        <td><span class="status ${item.attendance}">${item.attendance === "yes" ? "Asistirá" : "No asistirá"}</span></td>
        <td>${item.attendance === "yes" ? Number(item.adults_count ?? item.party_size ?? 0) : "—"}</td>
        <td>${item.attendance === "yes" ? Number(item.children_count || 0) : "—"}</td>
        <td class="long-cell">${safeText(item.dietary) || "—"}</td>
        <td class="long-cell">${safeText(item.message) || "—"}</td>
        <td>${safeText(dateLabel(item.created_at))}</td>
        <td class="actions"><button type="button" data-edit="${item.id}">Editar</button><button type="button" data-delete="${item.id}" class="delete-action">Eliminar</button></td>
      </tr>`).join("");
  }

  async function loadResponses() {
    $("#dashboard-feedback").textContent = "Actualizando...";
    try {
      const data = await api("admin/rsvps");
      responses = data.rsvps || [];
      render();
      $("#dashboard-feedback").textContent = "";
    } catch (error) {
      $("#dashboard-feedback").textContent = error.message;
    }
  }

  $("#login-form").addEventListener("submit", async event => {
    event.preventDefault();
    $("#login-error").textContent = "";
    const button = event.currentTarget.querySelector("button");
    button.disabled = true;
    try {
      const data = await api("admin/login", { method: "POST", body: JSON.stringify({ password: $("#password").value }) });
      token = data.token;
      sessionStorage.setItem("wedding_admin_token", token);
      $("#password").value = "";
      showDashboard();
      await loadResponses();
    } catch (error) {
      $("#login-error").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  $("#logout-button").addEventListener("click", logout);
  $("#refresh-button").addEventListener("click", loadResponses);
  $("#search-input").addEventListener("input", render);
  $("#filter-select").addEventListener("change", render);
  $("#dietary-filter").addEventListener("change", render);

  list.addEventListener("click", async event => {
    const editId = event.target.dataset.edit;
    const deleteId = event.target.dataset.delete;
    if (editId) {
      const item = responses.find(row => String(row.id) === editId);
      if (!item) return;
      $("#edit-id").value = item.id;
      $("#edit-name").value = item.guest_name;
      $("#edit-attendance").value = item.attendance;
      $("#edit-adults").value = Math.max(0, item.adults_count ?? item.party_size ?? 1);
      $("#edit-children").value = Math.max(0, item.children_count || 0);
      $("#edit-adults").disabled = item.attendance === "no";
      $("#edit-children").disabled = item.attendance === "no";
      $("#edit-dietary").value = item.dietary || "";
      $("#edit-message").value = item.message || "";
      dialog.showModal();
    }
    if (deleteId && window.confirm("¿Quieres eliminar esta confirmación? Esta acción no se puede deshacer.")) {
      try {
        await api("admin/rsvps/" + deleteId, { method: "DELETE" });
        await loadResponses();
      } catch (error) { $("#dashboard-feedback").textContent = error.message; }
    }
  });

  $("#edit-attendance").addEventListener("change", event => {
    $("#edit-adults").disabled = event.target.value === "no";
    $("#edit-children").disabled = event.target.value === "no";
  });
  $("#close-dialog").addEventListener("click", () => dialog.close());
  $("#edit-form").addEventListener("submit", async event => {
    event.preventDefault();
    const id = $("#edit-id").value;
    const body = {
      guestName: $("#edit-name").value,
      attendance: $("#edit-attendance").value,
      adultsCount: $("#edit-attendance").value === "yes" ? Number($("#edit-adults").value) : 0,
      childrenCount: $("#edit-attendance").value === "yes" ? Number($("#edit-children").value) : 0,
      dietary: $("#edit-dietary").value,
      message: $("#edit-message").value
    };
    if (body.attendance === "yes" && (body.adultsCount + body.childrenCount < 1 || body.adultsCount + body.childrenCount > 20)) {
      $("#dashboard-feedback").textContent = "Indica al menos una persona y un máximo de 20.";
      return;
    }
    const saveButton = $("#edit-form").querySelector("button[type=submit]");
    saveButton.disabled = true;
    try {
      await api("admin/rsvps/" + id, { method: "PATCH", body: JSON.stringify(body) });
      dialog.close();
      await loadResponses();
    } catch (error) { $("#dashboard-feedback").textContent = error.message; }
    finally { saveButton.disabled = false; }
  });

  $("#export-button").addEventListener("click", () => {
    const columns = ["Nombre", "Asistencia", "Adultos", "Niños", "Total personas", "Alergias o alimentación", "Mensaje", "Fecha de respuesta"];
    const rows = responses.map(item => [item.guest_name, item.attendance === "yes" ? "Asistirá" : "No asistirá", item.attendance === "yes" ? (item.adults_count ?? item.party_size) : 0, item.attendance === "yes" ? (item.children_count || 0) : 0, item.attendance === "yes" ? item.party_size : 0, item.dietary, item.message, dateLabel(item.created_at)]);
    const csv = [columns, ...rows].map(row => row.map(value => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(";")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "confirmaciones-boda-sandra-jose-joaquin.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  });

  if (token) {
    showDashboard();
    loadResponses();
  }
})();