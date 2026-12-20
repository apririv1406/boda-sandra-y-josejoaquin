(() => {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".main-nav");

  menuButton.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  });

  navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Abrir menú");
    });
  });

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  const weddingDate = new Date("2027-04-24T17:00:00+02:00").getTime();
  const updateCountdown = () => {
    const remaining = weddingDate - Date.now();
    const values = remaining <= 0
      ? [0, 0, 0, 0]
      : [
          Math.floor(remaining / 86400000),
          Math.floor((remaining / 3600000) % 24),
          Math.floor((remaining / 60000) % 60),
          Math.floor((remaining / 1000) % 60)
        ];
    ["days", "hours", "minutes", "seconds"].forEach((id, index) => {
      document.getElementById(id).textContent = String(values[index]).padStart(2, "0");
    });
  };
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  const attendanceInputs = document.querySelectorAll('input[name="attendance"]');
  const attendingFields = document.getElementById("attending-fields");
  attendanceInputs.forEach(input => {
    input.addEventListener("change", () => {
      const attending = input.value === "yes" && input.checked;
      if (attending) {
        attendingFields.hidden = false;
      } else if (input.checked) {
        attendingFields.hidden = true;
      }
    });
  });

  const form = document.getElementById("rsvp-form");
  form.addEventListener("submit", event => {
    event.preventDefault();
    document.getElementById("form-feedback").textContent =
      "Gracias. El envío online estará disponible cuando se conecte el sistema de confirmaciones.";
  });

  const timeline = document.querySelector(".timeline");
  const updateTimeline = () => {
    const rect = timeline.getBoundingClientRect();
    const progress = Math.max(0, Math.min(rect.height, window.innerHeight * 0.72 - rect.top));
    timeline.style.setProperty("--line-progress", progress + "px");
  };
  window.addEventListener("scroll", updateTimeline, { passive: true });
  window.addEventListener("resize", updateTimeline);
  updateTimeline();
})();