(function () {
  const configuredUrl = (window.COURSE_CSV_URL || "").trim();
  const csvUrl = configuredUrl || "courses.csv";
  const sessionCacheKey = "wfm-course-csv-v1";
  const statusElement = document.getElementById("course-status");

  function parseCsv(text) {
    const records = [];
    let record = [];
    let value = "";
    let quoted = false;

    for (let i = 0; i < text.length; i += 1) {
      const character = text[i];

      if (quoted) {
        if (character === '"' && text[i + 1] === '"') {
          value += '"';
          i += 1;
        } else if (character === '"') {
          quoted = false;
        } else {
          value += character;
        }
      } else if (character === '"' && value === "") {
        quoted = true;
      } else if (character === ",") {
        record.push(value);
        value = "";
      } else if (character === "\n" || character === "\r") {
        record.push(value);
        if (record.some((cell) => cell.trim() !== "")) {
          records.push(record);
        }
        record = [];
        value = "";
        if (character === "\r" && text[i + 1] === "\n") {
          i += 1;
        }
      } else {
        value += character;
      }
    }

    if (quoted) {
      throw new Error("The course CSV has an unclosed quoted field.");
    }
    record.push(value);
    if (record.some((cell) => cell.trim() !== "")) {
      records.push(record);
    }

    if (records.length < 2) {
      return [];
    }

    const headers = records.shift().map((header, index) =>
      (index === 0 ? header.replace(/^\uFEFF/, "") : header).trim().toLowerCase()
    );

    return records.map((cells) =>
      Object.fromEntries(headers.map((header, index) => [header, (cells[index] || "").trim()]))
    );
  }

  function textElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
      element.className = className;
    }
    element.textContent = text;
    return element;
  }

  function safeUrl(value) {
    const input = (value || "").trim();
    if (!input) {
      return "";
    }
    try {
      const url = new URL(input, window.location.href);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return "";
      }

      if (url.hostname === "drive.google.com") {
        const filePath = url.pathname.match(/^\/file\/d\/([^/]+)/);
        const fileId = filePath ? filePath[1] : url.searchParams.get("id");
        if (fileId && (filePath || ["/open", "/uc", "/thumbnail"].includes(url.pathname))) {
          return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1200`;
        }
      }

      return url.href;
    } catch {
      return "";
    }
  }

  function enabled(value) {
    return ["true", "yes", "1"].includes((value || "").trim().toLowerCase());
  }

  function activeCourses(rows) {
    const ids = new Set();
    return rows
      .filter((course) => {
        const id = (course.id || "").trim().toLowerCase();
        if (!enabled(course.active) || !/^[a-z0-9-]+$/.test(id) || !course.title || ids.has(id)) {
          return false;
        }
        ids.add(id);
        course.id = id;
        return true;
      })
      .sort((a, b) => {
        const orderA = Number(a.sort_order) || 0;
        const orderB = Number(b.sort_order) || 0;
        return orderA - orderB;
      });
  }

  function readSessionCsv() {
    try {
      const saved = window.sessionStorage.getItem(sessionCacheKey);
      if (!saved) {
        return null;
      }
      const snapshot = JSON.parse(saved);
      return snapshot.source === csvUrl && typeof snapshot.csv === "string" ? snapshot.csv : null;
    } catch (error) {
      console.warn("Unable to read the course snapshot from session storage:", error);
      return null;
    }
  }

  function saveSessionCsv(csv) {
    try {
      window.sessionStorage.setItem(sessionCacheKey, JSON.stringify({ source: csvUrl, csv }));
    } catch (error) {
      console.warn("Unable to save the course snapshot to session storage:", error);
    }
  }

  function addImage(parent, url, className, alt) {
    const source = safeUrl(url);
    if (!source) {
      return;
    }
    const image = document.createElement("img");
    image.className = className;
    image.src = source;
    image.alt = alt;
    image.loading = "lazy";
    image.addEventListener("error", () => image.remove(), { once: true });
    parent.append(image);
  }

  function renderCatalog(courses) {
    const list = document.getElementById("course-list");
    if (!list) {
      return;
    }
    list.replaceChildren();

    for (const course of courses) {
      const card = textElement("article", "card", "");
      if (course.badge) {
        card.append(textElement("div", "highlight", course.badge));
      }
      addImage(card, course.card_image_url, "card-image", course.title);
      card.append(textElement("h2", "", course.title));
      card.append(textElement("p", "", course.description));
      card.append(textElement("div", "price", course.price));

      const link = textElement("a", "btn", "Explore");
      link.href = `course.html?id=${encodeURIComponent(course.id)}`;
      card.append(link);
      list.append(card);
    }

    if (courses.length === 0) {
      statusElement.textContent = "No courses are currently available.";
      statusElement.hidden = false;
    } else {
      statusElement.hidden = true;
    }
  }

  function appendIfPresent(parent, tag, className, text) {
    if (text) {
      parent.append(textElement(tag, className, text));
    }
  }

  function renderDetail(courses) {
    const root = document.getElementById("course-detail");
    if (!root) {
      return;
    }

    const id = new URLSearchParams(window.location.search).get("id");
    const course = courses.find((item) => item.id === id);
    if (!course) {
      statusElement.textContent = "This course is unavailable or has been removed.";
      statusElement.hidden = false;
      return;
    }

    statusElement.hidden = true;
    document.title = `${course.title} | WFM Gurukul`;

    const content = document.createElement("div");
    if (course.detail_badge || course.badge) {
      content.append(textElement("div", "badge", course.detail_badge || course.badge));
    }
    content.append(textElement("h1", "", course.title));
    appendIfPresent(content, "h2", "", course.subtitle);
    appendIfPresent(content, "h2", "course-price", `Pay only ${course.price}`);
    addImage(content, course.image_url, "hero-img", course.title);

    const details = document.createElement("div");
    details.className = "details";
    for (const [label, value] of [
      ["📅 Duration", course.duration],
      ["🎓 Total Classes", course.classes],
      ["💻", course.format],
      ["👥", course.max_candidates],
    ]) {
      if (value) {
        details.append(textElement("div", "detail-card", `${label}: ${value}`));
      }
    }
    if (details.childElementCount) {
      content.append(details);
    }

    const features = (course.features || "").split("|").map((item) => item.trim()).filter(Boolean);
    if (features.length) {
      const featureList = document.createElement("div");
      featureList.className = "details";
      features.forEach((feature) => featureList.append(textElement("div", "detail-card", `🎯 ${feature}`)));
      content.append(featureList);
    }

    const topics = (course.topics || "").split("|").map((item) => item.trim()).filter(Boolean);
    if (topics.length) {
      const topicSection = document.createElement("section");
      topicSection.className = "topics-new";
      topicSection.append(textElement("h3", "", "📚 Course Topics"));
      const topicList = document.createElement("ol");
      topics.forEach((topic) => topicList.append(textElement("li", "", topic)));
      topicSection.append(topicList);
      content.append(topicSection);
    }

    const enrollUrl = safeUrl(course.enroll_url);
    if (enrollUrl) {
      const cta = document.createElement("div");
      cta.className = "cta";
      const link = textElement("a", "btn", course.enroll_label || "Enroll Now");
      link.href = enrollUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      cta.append(link);
      content.append(cta);
    }

    if (course.one_time_payment || course.installment_option || course.reservation || course.payment_note || course.qr_image_url) {
      const payment = document.createElement("section");
      payment.className = "payment";
      payment.append(textElement("h3", "", "💰 Fees & Payment"));
      appendIfPresent(payment, "p", "", course.one_time_payment ? `One-time Payment: ${course.one_time_payment}` : "");
      appendIfPresent(payment, "p", "", course.installment_option ? `Installment Option: ${course.installment_option}` : "");
      appendIfPresent(payment, "p", "", course.reservation ? `Seat Reservation: ${course.reservation}` : "");
      appendIfPresent(payment, "p", "", course.payment_note);
      addImage(payment, course.qr_image_url, "payment-image", "Payment QR code");
      content.append(payment);
    }

    const footer = document.createElement("footer");
    footer.className = "footer";
    appendIfPresent(footer, "p", "", course.footer_message);
    if (course.email) {
      const email = textElement("a", "", course.email);
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(course.email)) {
        email.href = `mailto:${course.email}`;
      }
      footer.append(textElement("p", "", "📧 Email: "));
      footer.lastElementChild.append(email);
    }
    if (course.phone) {
      const phone = textElement("a", "", course.phone);
      if (/^[+0-9(). -]+$/.test(course.phone)) {
        phone.href = `tel:${course.phone.replace(/[^\d+]/g, "")}`;
      }
      footer.append(textElement("p", "", "📞 Phone: "));
      footer.lastElementChild.append(phone);
    }
    content.append(footer);
    root.replaceChildren(content);
    root.hidden = false;
  }

  async function loadCourses() {
    try {
      const navigationType = window.performance?.getEntriesByType?.("navigation")?.[0]?.type;
      const cachedCsv = navigationType === "reload" ? null : readSessionCsv();
      if (cachedCsv !== null) {
        renderCourses(cachedCsv);
        return;
      }

      const requestUrl = new URL(csvUrl, window.location.href);
      if (configuredUrl) {
        requestUrl.searchParams.set("usp", `sharing_${Date.now()}`);
      }
      const response = await fetch(requestUrl.href, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Course CSV request failed (${response.status}).`);
      }
      const csv = await response.text();
      renderCourses(csv);
      saveSessionCsv(csv);
    } catch (error) {
      console.error("Unable to load courses:", error);
      if (statusElement) {
        statusElement.textContent = "Courses could not be loaded. Check the published Google Sheets CSV URL and try again.";
        statusElement.hidden = false;
      }
    }
  }

  function renderCourses(csv) {
    const courses = activeCourses(parseCsv(csv));
    renderCatalog(courses);
    renderDetail(courses);
    if (!configuredUrl && courses.length > 0 && statusElement && document.getElementById("course-list")) {
      statusElement.textContent = "Using the included sample catalog. Publish your Google Sheet and set its CSV URL in courses-config.js to sync changes.";
      statusElement.hidden = false;
    }
  }

  loadCourses();
})();
