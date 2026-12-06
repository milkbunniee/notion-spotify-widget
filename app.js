(function () {
  "use strict";

  const STORAGE_KEYS = {
    size: "vivi_widget_size_v1",
    timezone: "vivi_widget_timezone_v1",
    palette: "vivi_widget_palette_v1",
    spotify: "vivi_widget_spotify_v1",
    reminders: "vivi_widget_reminders_v1"
  };

  const VALID_SIZES = ["small", "medium", "large", "custom"];
  const DEFAULT_SIZE = "medium";
  const DEFAULT_CUSTOM_WIDTH = 400;
  const DEFAULT_CUSTOM_HEIGHT = 540;
  const DEFAULT_TIMEZONE = "America/Sao_Paulo";

  const DEFAULT_PALETTE = {
    outerBg: "#FBC7DC",
    panelBg: "#FFFFFF",
    border: "#E8E4F0",
    accent: "#F2B5CA",
    controls: "#F7C2D5",
    spotifyBg: "#FCD6E3",
    remindersBg: "#ECEFF6",
    textPrimary: "#1D1B20",
    textSecondary: "#595563"
  };

  const PALETTE_FIELDS = [
    {
      key: "outerBg",
      cssVar: "--color-outer-bg",
      label: "Fundo externo",
      desc: "Área externa ao redor do painel"
    },
    {
      key: "panelBg",
      cssVar: "--color-panel-bg",
      label: "Painel principal",
      desc: "Fundo do cartão vertical principal"
    },
    {
      key: "border",
      cssVar: "--color-border",
      label: "Moldura e bordas",
      desc: "Contorno do painel e bordas internas"
    },
    {
      key: "accent",
      cssVar: "--color-accent",
      label: "Relógio e destaques",
      desc: "Números do relógio e acentos visuais"
    },
    {
      key: "controls",
      cssVar: "--color-controls",
      label: "Ícones e botões",
      desc: "Círculos superiores e botões principais"
    },
    {
      key: "spotifyBg",
      cssVar: "--color-spotify-bg",
      label: "Cartão do Spotify",
      desc: "Fundo externo do cartão do player"
    },
    {
      key: "remindersBg",
      cssVar: "--color-reminders-bg",
      label: "Cartão de lembretes",
      desc: "Fundo do cartão da central de lembretes"
    },
    {
      key: "textPrimary",
      cssVar: "--color-text-primary",
      label: "Texto principal",
      desc: "Títulos, data e rótulos principais"
    },
    {
      key: "textSecondary",
      cssVar: "--color-text-secondary",
      label: "Texto secundário",
      desc: "Subtítulos, descrições e horários"
    }
  ];

  const SPOTIFY_TYPE_LABELS = {
    track: "Faixa no Spotify",
    album: "Álbum no Spotify",
    playlist: "Playlist no Spotify",
    artist: "Artista no Spotify",
    show: "Podcast no Spotify",
    episode: "Episódio no Spotify"
  };

  // --- Estado da aplicação ---
  const state = {
    storageBlocked: false,
    size: DEFAULT_SIZE,
    customWidth: DEFAULT_CUSTOM_WIDTH,
    customHeight: DEFAULT_CUSTOM_HEIGHT,
    timezone: DEFAULT_TIMEZONE,
    savedPalette: { ...DEFAULT_PALETTE },
    draftPalette: { ...DEFAULT_PALETTE },
    invalidHexKeys: new Set(),
    spotify: null, // { url, type, id, title, subtitle, thumbnailUrl }
    spotifyExpanded: false,
    spotifyController: null,
    spotifyControllerReady: false,
    spotifyPlaying: false,
    spotifyIframeApi: null,
    spotifyApiFailed: false,
    reminders: [],
    remindersExpanded: false,
    activeReminderTab: "today",
    editingReminderId: null,
    addingSubtaskForId: null,
    confirmDeleteId: null,
    knownOverdueIds: new Set()
  };

  // --- Elementos DOM ---
  const el = {
    widgetPanel: document.getElementById("widget-panel"),
    storageWarning: document.getElementById("storage-warning"),
    clockTime: document.getElementById("clock-time"),
    clockDate: document.getElementById("clock-date"),
    settingsToggle: document.getElementById("settings-toggle"),
    settingsDrawer: document.getElementById("settings-drawer"),
    settingsCloseBtn: document.getElementById("settings-close-btn"),
    sizeButtons: Array.from(document.querySelectorAll(".size-option-btn")),
    customSizeFields: document.getElementById("custom-size-fields"),
    customWidthInput: document.getElementById("custom-width-input"),
    customHeightInput: document.getElementById("custom-height-input"),
    customSizeFeedback: document.getElementById("custom-size-feedback"),
    timezoneSelect: document.getElementById("timezone-select"),
    timezoneFeedback: document.getElementById("timezone-feedback"),
    colorsToggleBtn: document.getElementById("colors-toggle-btn"),
    paletteEditor: document.getElementById("palette-editor"),
    colorFieldsList: document.getElementById("color-fields-list"),
    contrastWarning: document.getElementById("contrast-warning"),
    contrastWarningList: document.getElementById("contrast-warning-list"),
    paletteSaveBtn: document.getElementById("palette-save-btn"),
    paletteCancelBtn: document.getElementById("palette-cancel-btn"),
    paletteResetBtn: document.getElementById("palette-reset-btn"),
    paletteFeedback: document.getElementById("palette-feedback"),
    progressBarTrack: document.getElementById("progress-bar-track"),
    progressBarFill: document.getElementById("progress-bar-fill"),
    progressCountText: document.getElementById("progress-count-text"),

    spotifyCard: document.getElementById("spotify-card"),
    spotifyLinkToggle: document.getElementById("spotify-link-toggle"),
    spotifyExpandToggle: document.getElementById("spotify-expand-toggle"),
    spotifyCoverImg: document.getElementById("spotify-cover-img"),
    spotifyCoverPlaceholder: document.getElementById("spotify-cover-placeholder"),
    spotifyTitle: document.getElementById("spotify-title"),
    spotifySubtitle: document.getElementById("spotify-subtitle"),
    spotifyEmptyCta: document.getElementById("spotify-empty-cta"),
    spotifyPlayToggle: document.getElementById("spotify-play-toggle"),
    spotifyIconPlay: document.getElementById("spotify-icon-play"),
    spotifyIconPause: document.getElementById("spotify-icon-pause"),
    spotifyLinkForm: document.getElementById("spotify-link-form"),
    spotifyUrlInput: document.getElementById("spotify-url-input"),
    spotifySaveBtn: document.getElementById("spotify-save-btn"),
    spotifyCancelLinkBtn: document.getElementById("spotify-cancel-link-btn"),
    spotifyLinkFeedback: document.getElementById("spotify-link-feedback"),
    spotifyExpandedArea: document.getElementById("spotify-expanded-area"),
    spotifyEmbedStatus: document.getElementById("spotify-embed-status"),
    spotifyEmbedSlot: document.getElementById("spotify-embed-slot"),
    spotifyExpandedActions: document.getElementById("spotify-expanded-actions"),
    spotifyOpenExternal: document.getElementById("spotify-open-external"),
    spotifyChangeLinkBtn: document.getElementById("spotify-change-link-btn"),
    spotifyRemoveLinkBtn: document.getElementById("spotify-remove-link-btn"),

    remindersCard: document.getElementById("reminders-card"),
    remindersToggleBtn: document.getElementById("reminders-toggle-btn"),
    remindersSummaryTitle: document.getElementById("reminders-summary-title"),
    remindersSummarySubtitle: document.getElementById("reminders-summary-subtitle"),
    remindersSummaryBadge: document.getElementById("reminders-summary-badge"),
    remindersSummaryTime: document.getElementById("reminders-summary-time"),
    remindersExpandedArea: document.getElementById("reminders-expanded-area"),
    reminderNewBtn: document.getElementById("reminder-new-btn"),
    remindersCollapseBtn: document.getElementById("reminders-collapse-btn"),
    reminderForm: document.getElementById("reminder-form"),
    reminderFormHeading: document.getElementById("reminder-form-heading"),
    reminderTitleInput: document.getElementById("reminder-title-input"),
    reminderDescInput: document.getElementById("reminder-desc-input"),
    reminderDateInput: document.getElementById("reminder-date-input"),
    reminderTimeInput: document.getElementById("reminder-time-input"),
    reminderFormError: document.getElementById("reminder-form-error"),
    reminderCancelBtn: document.getElementById("reminder-cancel-btn"),
    tabButtons: Array.from(document.querySelectorAll(".tab-btn")),
    tabCountToday: document.getElementById("tab-count-today"),
    tabCountUpcoming: document.getElementById("tab-count-upcoming"),
    tabCountArchived: document.getElementById("tab-count-archived"),
    remindersList: document.getElementById("reminders-list")
  };

  // --- Armazenamento seguro ---
  function checkStorageAvailability() {
    try {
      const probe = "__vivi_probe__";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      state.storageBlocked = false;
    } catch (_) {
      state.storageBlocked = true;
    }
    el.storageWarning.hidden = !state.storageBlocked;
  }

  function storageGet(key, fallback) {
    if (state.storageBlocked) return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    if (state.storageBlocked) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      state.storageBlocked = true;
      el.storageWarning.hidden = false;
      return false;
    }
  }

  function storageRemove(key) {
    if (state.storageBlocked) return;
    try {
      window.localStorage.removeItem(key);
    } catch (_) {
      state.storageBlocked = true;
      el.storageWarning.hidden = false;
    }
  }

  // --- Utilitários de cor e contraste ---
  function normalizeHex(input) {
    if (typeof input !== "string") return null;
    const trimmed = input.trim();
    const match3 = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
    if (match3) {
      const [r, g, b] = match3[1].toUpperCase().split("");
      return `#${r}${r}${g}${g}${b}${b}`;
    }
    const match6 = /^#([0-9a-fA-F]{6})$/.exec(trimmed);
    if (match6) {
      return `#${match6[1].toUpperCase()}`;
    }
    return null;
  }

  function hexToRgb(hex) {
    const norm = normalizeHex(hex);
    if (!norm) return { r: 0, g: 0, b: 0 };
    const intVal = parseInt(norm.slice(1), 16);
    return {
      r: (intVal >> 16) & 255,
      g: (intVal >> 8) & 255,
      b: intVal & 255
    };
  }

  function mixHex(hexA, hexB, weightB) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightB));
    const r = Math.round(a.r * (1 - w) + b.r * w);
    const g = Math.round(a.g * (1 - w) + b.g * w);
    const bl = Math.round(a.b * (1 - w) + b.b * w);
    return (
      "#" +
      [r, g, bl]
        .map((n) => n.toString(16).padStart(2, "0").toUpperCase())
        .join("")
    );
  }

  function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  }

  function contrastRatio(hexA, hexB) {
    const l1 = relativeLuminance(hexA);
    const l2 = relativeLuminance(hexB);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function applyPaletteToDom(palette) {
    const rootStyle = document.documentElement.style;
    for (const field of PALETTE_FIELDS) {
      const validHex = normalizeHex(palette[field.key]) || DEFAULT_PALETTE[field.key];
      rootStyle.setProperty(field.cssVar, validHex);
    }

    // Cores derivadas para harmonia e legibilidade dos botões
    const controlsHex = normalizeHex(palette.controls) || DEFAULT_PALETTE.controls;
    const panelHex = normalizeHex(palette.panelBg) || DEFAULT_PALETTE.panelBg;
    const remindersHex = normalizeHex(palette.remindersBg) || DEFAULT_PALETTE.remindersBg;
    const accentHex = normalizeHex(palette.accent) || DEFAULT_PALETTE.accent;

    const controlsInk = relativeLuminance(controlsHex) > 0.36 ? "#1D1B20" : "#FFFFFF";
    const trayBg = mixHex(panelHex, controlsHex, 0.16);
    const surfaceSoft = mixHex(panelHex, remindersHex, 0.45);
    const progressFill = mixHex(panelHex, accentHex, 0.88);
    const progressTrack = mixHex(panelHex, remindersHex, 0.52);
    const heartColor =
      relativeLuminance(accentHex) > 0.72 ? mixHex(accentHex, "#C93B66", 0.35) : accentHex;

    rootStyle.setProperty("--color-controls-ink", controlsInk);
    rootStyle.setProperty("--color-tray-bg", trayBg);
    rootStyle.setProperty("--color-surface-soft", surfaceSoft);
    rootStyle.setProperty("--color-progress-fill", progressFill);
    rootStyle.setProperty("--color-progress-track", progressTrack);
    rootStyle.setProperty("--color-heart", heartColor);
  }

  function evaluateContrastWarnings(palette) {
    const warnings = [];
    const checks = [
      {
        fg: palette.textPrimary,
        bg: palette.panelBg,
        min: 4.5,
        label: "Texto principal sobre o painel principal"
      },
      {
        fg: palette.textSecondary,
        bg: palette.panelBg,
        min: 4.5,
        label: "Texto secundário sobre o painel principal"
      },
      {
        fg: palette.textPrimary,
        bg: palette.spotifyBg,
        min: 4.5,
        label: "Texto principal sobre o cartão do Spotify"
      },
      {
        fg: palette.textSecondary,
        bg: palette.spotifyBg,
        min: 4.5,
        label: "Texto secundário sobre o cartão do Spotify"
      },
      {
        fg: palette.textPrimary,
        bg: palette.remindersBg,
        min: 4.5,
        label: "Texto principal sobre o cartão de lembretes"
      },
      {
        fg: palette.textSecondary,
        bg: palette.remindersBg,
        min: 4.5,
        label: "Texto secundário sobre o cartão de lembretes"
      }
    ];

    for (const check of checks) {
      const ratio = contrastRatio(check.fg, check.bg);
      if (ratio < check.min) {
        warnings.push(`${check.label} (${ratio.toFixed(1)}:1)`);
      }
    }

    const clockRatio = contrastRatio(palette.accent, palette.panelBg);
    const isCustomClockOrPanel =
      normalizeHex(palette.accent) !== DEFAULT_PALETTE.accent ||
      normalizeHex(palette.panelBg) !== DEFAULT_PALETTE.panelBg;
    if (clockRatio < 1.5 || (isCustomClockOrPanel && clockRatio < 2.2)) {
      warnings.push(`Relógio e destaques sobre o painel principal (${clockRatio.toFixed(1)}:1)`);
    }

    return warnings;
  }

  function renderContrastWarnings(palette) {
    const warnings = evaluateContrastWarnings(palette);
    el.contrastWarningList.innerHTML = "";
    if (warnings.length === 0) {
      el.contrastWarning.hidden = true;
      return;
    }
    for (const msg of warnings) {
      const li = document.createElement("li");
      li.textContent = msg;
      el.contrastWarningList.appendChild(li);
    }
    el.contrastWarning.hidden = false;
  }

  function renderPaletteFields() {
    el.colorFieldsList.innerHTML = "";
    for (const field of PALETTE_FIELDS) {
      const row = document.createElement("div");
      row.className = "color-field-row";

      const meta = document.createElement("div");
      meta.className = "color-field-meta";

      const label = document.createElement("label");
      label.className = "color-field-name";
      label.setAttribute("for", `hex-input-${field.key}`);
      label.textContent = field.label;

      const desc = document.createElement("span");
      desc.className = "color-field-desc";
      desc.textContent = field.desc;

      meta.appendChild(label);
      meta.appendChild(desc);

      const inputs = document.createElement("div");
      inputs.className = "color-field-inputs";

      const picker = document.createElement("input");
      picker.type = "color";
      picker.className = "color-swatch-picker";
      picker.id = `swatch-${field.key}`;
      picker.value = state.draftPalette[field.key];
      picker.setAttribute("aria-label", `Amostra de cor: ${field.label}`);

      const hexInput = document.createElement("input");
      hexInput.type = "text";
      hexInput.className = "field-input hex-input";
      hexInput.id = `hex-input-${field.key}`;
      hexInput.value = state.draftPalette[field.key];
      hexInput.maxLength = 7;
      hexInput.placeholder = "#RRGGBB";
      hexInput.autocomplete = "off";
      hexInput.spellcheck = false;

      const errorEl = document.createElement("p");
      errorEl.className = "field-error";
      errorEl.id = `hex-error-${field.key}`;
      errorEl.hidden = true;

      picker.addEventListener("input", () => {
        const val = picker.value.toUpperCase();
        hexInput.value = val;
        hexInput.classList.remove("is-invalid");
        errorEl.hidden = true;
        state.invalidHexKeys.delete(field.key);
        state.draftPalette[field.key] = val;
        applyPaletteToDom(state.draftPalette);
        renderContrastWarnings(state.draftPalette);
        el.paletteFeedback.textContent = "Prévia atualizada. Clique em Salvar paleta para confirmar.";
      });

      hexInput.addEventListener("input", () => {
        const normalized = normalizeHex(hexInput.value);
        if (!normalized) {
          hexInput.classList.add("is-invalid");
          errorEl.textContent = "Código inválido. Use #RGB ou #RRGGBB (ex.: #F2B5CA).";
          errorEl.hidden = false;
          state.invalidHexKeys.add(field.key);
          return;
        }
        hexInput.classList.remove("is-invalid");
        errorEl.hidden = true;
        state.invalidHexKeys.delete(field.key);
        picker.value = normalized;
        state.draftPalette[field.key] = normalized;
        applyPaletteToDom(state.draftPalette);
        renderContrastWarnings(state.draftPalette);
        el.paletteFeedback.textContent = "Prévia atualizada. Clique em Salvar paleta para confirmar.";
      });

      inputs.appendChild(picker);
      inputs.appendChild(hexInput);
      row.appendChild(meta);
      row.appendChild(inputs);
      row.appendChild(errorEl);
      el.colorFieldsList.appendChild(row);
    }
    renderContrastWarnings(state.draftPalette);
  }

  function syncPaletteInputsFromDraft() {
    state.invalidHexKeys.clear();
    for (const field of PALETTE_FIELDS) {
      const picker = document.getElementById(`swatch-${field.key}`);
      const hexInput = document.getElementById(`hex-input-${field.key}`);
      const errorEl = document.getElementById(`hex-error-${field.key}`);
      if (picker) picker.value = state.draftPalette[field.key];
      if (hexInput) {
        hexInput.value = state.draftPalette[field.key];
        hexInput.classList.remove("is-invalid");
      }
      if (errorEl) errorEl.hidden = true;
    }
    renderContrastWarnings(state.draftPalette);
  }

  // --- Fuso horário, Relógio e Data ---
  function isValidTimeZone(tz) {
    if (typeof tz !== "string" || !tz) return false;
    try {
      Intl.DateTimeFormat("pt-BR", { timeZone: tz });
      return true;
    } catch (_) {
      return false;
    }
  }

  function getZonedParts(ms, timeZone) {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    });
    const parts = formatter.formatToParts(new Date(ms));
    const map = {};
    for (const part of parts) {
      if (part.type !== "literal") {
        map[part.type] = Number(part.value);
      }
    }
    const pad = (n) => String(n).padStart(2, "0");
    return {
      year: map.year,
      month: map.month,
      day: map.day,
      hour: map.hour === 24 ? 0 : map.hour,
      minute: map.minute,
      second: map.second,
      dateKey: `${map.year}-${pad(map.month)}-${pad(map.day)}`,
      timeKey: `${pad(map.hour === 24 ? 0 : map.hour)}:${pad(map.minute)}`
    };
  }

  function zonedDateTimeToUtcMs(dateStr, timeStr, timeZone) {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeStr);
    if (!dateMatch || !timeMatch) return null;

    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    const hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2]);

    const targetUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
    let candidate = targetUtc;

    for (let i = 0; i < 2; i++) {
      const zoned = getZonedParts(candidate, timeZone);
      const zonedAsUtc = Date.UTC(
        zoned.year,
        zoned.month - 1,
        zoned.day,
        zoned.hour,
        zoned.minute,
        zoned.second,
        0
      );
      candidate -= zonedAsUtc - targetUtc;
    }
    return candidate;
  }

  function formatPortugueseDate(ms, timeZone) {
    const raw = new Intl.DateTimeFormat("pt-BR", {
      timeZone,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(new Date(ms));
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  function formatShortZonedDate(ms, timeZone) {
    return new Intl.DateTimeFormat("pt-BR", {
      timeZone,
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(new Date(ms));
  }

  function updateClockAndDueStates() {
    const nowMs = Date.now();
    const parts = getZonedParts(nowMs, state.timezone);

    el.clockTime.textContent = parts.timeKey;
    el.clockTime.setAttribute("datetime", `${parts.dateKey}T${parts.timeKey}`);
    el.clockDate.textContent = formatPortugueseDate(nowMs, state.timezone);

    refreshReminderDueStates(nowMs);
  }

  // --- Central de Tarefas e Lembretes (Bullet Journal) ---
  function generateId(prefix) {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function getNextCalendarDateKey(dateKey) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
    if (!match) return dateKey;
    const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1));
    const pad = (n) => String(n).padStart(2, "0");
    return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
  }

  function loadReminders() {
    const raw = storageGet(STORAGE_KEYS.reminders, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.dueAtMs === "number" &&
          Number.isFinite(item.dueAtMs)
      )
      .map((item) => ({
        ...item,
        completed: Boolean(item.completed),
        archived: Boolean(item.archived),
        postponed: Boolean(item.postponed),
        completedAtMs: typeof item.completedAtMs === "number" ? item.completedAtMs : null,
        subtasks: Array.isArray(item.subtasks)
          ? item.subtasks.filter((sub) => sub && typeof sub.id === "string" && typeof sub.title === "string")
          : []
      }));
  }

  function saveReminders() {
    storageSet(STORAGE_KEYS.reminders, state.reminders);
  }

  function isReminderOverdue(item, nowMs) {
    return !item.archived && !item.completed && item.dueAtMs <= nowMs;
  }

  function getReminderBuckets(nowMs) {
    const todayKey = getZonedParts(nowMs, state.timezone).dateKey;
    const todayItems = [];
    const upcomingItems = [];
    const archivedItems = [];

    for (const item of state.reminders) {
      if (item.archived) {
        archivedItems.push(item);
        continue;
      }
      const itemDateKey = getZonedParts(item.dueAtMs, state.timezone).dateKey;
      const completedToday =
        item.completed &&
        item.completedAtMs &&
        getZonedParts(item.completedAtMs, state.timezone).dateKey === todayKey;

      if (itemDateKey === todayKey || (!item.completed && item.dueAtMs <= nowMs) || completedToday) {
        todayItems.push(item);
      } else if (itemDateKey > todayKey) {
        upcomingItems.push(item);
      }
    }

    todayItems.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return a.dueAtMs - b.dueAtMs;
    });
    upcomingItems.sort((a, b) => a.dueAtMs - b.dueAtMs);
    archivedItems.sort((a, b) => (b.updatedAtMs || b.dueAtMs) - (a.updatedAtMs || a.dueAtMs));

    return { todayItems, upcomingItems, archivedItems, todayKey };
  }

  function renderTaskProgress(nowMs) {
    const { todayItems } = getReminderBuckets(nowMs);
    const total = todayItems.length;
    const completed = todayItems.filter((item) => item.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    el.progressBarFill.style.width = `${percent}%`;
    el.progressBarTrack.setAttribute("aria-valuenow", String(percent));
    const noun = total === 1 ? "tarefa concluída" : "tarefas concluídas";
    el.progressCountText.textContent = `${completed} de ${total} ${noun}`;
  }

  function createHeartButton(isCompleted, ariaLabel, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "heart-btn";
    if (isCompleted) btn.classList.add("is-completed");
    btn.setAttribute("aria-pressed", String(isCompleted));
    btn.setAttribute("aria-label", ariaLabel);
    btn.title = isCompleted ? "Desfazer conclusão" : "Marcar como concluída";
    btn.innerHTML = isCompleted
      ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7-4.55-7-9.8A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 3.2c0 5.25-7 9.8-7 9.8z"></path></svg>'
      : '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7-4.55-7-9.8A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 3.2c0 5.25-7 9.8-7 9.8z"></path></svg>';
    btn.addEventListener("click", onClick);
    return btn;
  }

  function createOverdueAlertIcon() {
    const span = document.createElement("span");
    span.className = "overdue-alert-icon";
    span.title = "Prazo vencido";
    span.setAttribute("aria-label", "Tarefa atrasada");
    span.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
    return span;
  }

  function createPostponedArrowBadge() {
    const span = document.createElement("span");
    span.className = "postponed-arrow-badge";
    span.title = "Adiada para amanhã";
    span.innerHTML =
      '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg> Adiada';
    return span;
  }

  function postponeTaskToTomorrow(item) {
    const nowMs = Date.now();
    const todayKey = getZonedParts(nowMs, state.timezone).dateKey;
    const tomorrowKey = getNextCalendarDateKey(todayKey);
    const parts = getZonedParts(item.dueAtMs, state.timezone);
    const targetDateKey = parts.dateKey > todayKey ? getNextCalendarDateKey(parts.dateKey) : tomorrowKey;
    const newDueAtMs = zonedDateTimeToUtcMs(targetDateKey, parts.timeKey, state.timezone);
    if (newDueAtMs === null) return;

    item.dueAtMs = newDueAtMs;
    item.postponed = true;
    item.updatedAtMs = nowMs;
    saveReminders();
    refreshReminderDueStates(nowMs);
  }

  function renderRemindersSummary(nowMs) {
    const activePending = state.reminders.filter((item) => !item.archived && !item.completed);
    const todayKey = getZonedParts(nowMs, state.timezone).dateKey;

    const overdue = activePending
      .filter((item) => item.dueAtMs <= nowMs)
      .sort((a, b) => a.dueAtMs - b.dueAtMs);

    const todayUpcoming = activePending
      .filter((item) => {
        const key = getZonedParts(item.dueAtMs, state.timezone).dateKey;
        return key === todayKey && item.dueAtMs > nowMs;
      })
      .sort((a, b) => a.dueAtMs - b.dueAtMs);

    const futurePendingCount = activePending.filter(
      (item) => getZonedParts(item.dueAtMs, state.timezone).dateKey > todayKey
    ).length;

    const totalTodayAndOverdue = overdue.length + todayUpcoming.length;

    let newlyTriggered = false;
    const currentOverdueIds = new Set(overdue.map((item) => item.id));
    for (const id of currentOverdueIds) {
      if (!state.knownOverdueIds.has(id)) {
        newlyTriggered = true;
      }
    }
    state.knownOverdueIds = currentOverdueIds;

    if (overdue.length > 0) {
      const first = overdue[0];
      const parts = getZonedParts(first.dueAtMs, state.timezone);
      const otherPending = activePending.length - 1;

      el.remindersCard.classList.add("has-overdue");
      if (newlyTriggered) {
        el.remindersCard.classList.remove("just-triggered");
        void el.remindersCard.offsetWidth;
        el.remindersCard.classList.add("just-triggered");
      }

      el.remindersSummaryTitle.textContent = first.title;
      const detailParts = [];
      if (first.description) detailParts.push(first.description);
      if (parts.dateKey < todayKey) {
        detailParts.push(`De ${formatShortZonedDate(first.dueAtMs, state.timezone)}`);
      }
      if (otherPending > 0) {
        detailParts.push(`+${otherPending} pendente${otherPending > 1 ? "s" : ""}`);
      }
      el.remindersSummarySubtitle.textContent =
        detailParts.length > 0 ? detailParts.join(" · ") : "Lembrete vencido";
      el.remindersSummaryBadge.hidden = false;
      el.remindersSummaryTime.textContent = parts.timeKey;
      return;
    }

    el.remindersCard.classList.remove("has-overdue", "just-triggered");
    el.remindersSummaryBadge.hidden = true;

    if (todayUpcoming.length > 0) {
      const next = todayUpcoming[0];
      const parts = getZonedParts(next.dueAtMs, state.timezone);
      const otherPending = activePending.length - 1;

      el.remindersSummaryTitle.textContent = next.title;
      const detailParts = [];
      if (next.description) detailParts.push(next.description);
      if (otherPending > 0) {
        detailParts.push(`+${otherPending} pendente${otherPending > 1 ? "s" : ""}`);
      }
      el.remindersSummarySubtitle.textContent =
        detailParts.length > 0 ? detailParts.join(" · ") : "Próximo lembrete de hoje";
      el.remindersSummaryTime.textContent = parts.timeKey;
      return;
    }

    el.remindersSummaryTitle.textContent = "Nenhuma tarefa pendente hoje";
    if (totalTodayAndOverdue === 0 && futurePendingCount > 0) {
      el.remindersSummarySubtitle.textContent = `${futurePendingCount} pendente${
        futurePendingCount > 1 ? "s" : ""
      } nos próximos dias`;
    } else {
      el.remindersSummarySubtitle.textContent = "Toque para abrir suas tarefas";
    }
    el.remindersSummaryTime.textContent = "";
  }

  function renderRemindersList(nowMs) {
    const { todayItems, upcomingItems, archivedItems } = getReminderBuckets(nowMs);
    el.tabCountToday.textContent = String(todayItems.length);
    el.tabCountUpcoming.textContent = String(upcomingItems.length);
    el.tabCountArchived.textContent = String(archivedItems.length);

    let items = todayItems;
    let emptyText = "Nenhuma tarefa pendente hoje.";
    if (state.activeReminderTab === "upcoming") {
      items = upcomingItems;
      emptyText = "Nenhuma tarefa agendada para os próximos dias.";
    } else if (state.activeReminderTab === "archived") {
      items = archivedItems;
      emptyText = "Nenhuma tarefa arquivada.";
    }

    el.remindersList.innerHTML = "";
    if (items.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "reminder-empty-item";
      emptyLi.textContent = emptyText;
      el.remindersList.appendChild(emptyLi);
      return;
    }

    for (const item of items) {
      const overdue = isReminderOverdue(item, nowMs);
      const parts = getZonedParts(item.dueAtMs, state.timezone);

      const li = document.createElement("li");
      li.className = "reminder-item";
      if (overdue) li.classList.add("is-overdue");
      if (item.completed) li.classList.add("is-completed");

      const top = document.createElement("div");
      top.className = "reminder-item-top";

      if (!item.archived) {
        const heartBtn = createHeartButton(
          item.completed,
          item.completed ? `Desfazer conclusão de ${item.title}` : `Concluir ${item.title}`,
          () => {
            item.completed = !item.completed;
            item.completedAtMs = item.completed ? Date.now() : null;
            item.updatedAtMs = Date.now();
            saveReminders();
            refreshReminderDueStates(Date.now());
          }
        );
        top.appendChild(heartBtn);
      }

      const main = document.createElement("div");
      main.className = "reminder-item-main";

      const titleRow = document.createElement("div");
      titleRow.className = "reminder-title-row";

      const title = document.createElement("p");
      title.className = "reminder-item-title";
      title.textContent = item.title;
      titleRow.appendChild(title);

      if (overdue) {
        titleRow.appendChild(createOverdueAlertIcon());
      }
      if (item.postponed && !item.completed && !item.archived) {
        titleRow.appendChild(createPostponedArrowBadge());
      }
      main.appendChild(titleRow);

      if (item.description) {
        const desc = document.createElement("p");
        desc.className = "reminder-item-desc";
        desc.textContent = item.description;
        main.appendChild(desc);
      }

      const dt = document.createElement("span");
      dt.className = "reminder-item-datetime";
      dt.textContent = `${formatShortZonedDate(item.dueAtMs, state.timezone)} · ${parts.timeKey}`;
      main.appendChild(dt);

      const badges = document.createElement("div");
      badges.className = "reminder-badges";
      if (overdue) {
        const b = document.createElement("span");
        b.className = "status-badge overdue";
        b.textContent = "Atrasada";
        badges.appendChild(b);
      }
      if (item.completed) {
        const b = document.createElement("span");
        b.className = "status-badge completed";
        b.textContent = "Concluída";
        badges.appendChild(b);
      }
      if (item.archived) {
        const b = document.createElement("span");
        b.className = "status-badge archived";
        b.textContent = "Arquivada";
        badges.appendChild(b);
      }

      top.appendChild(main);
      top.appendChild(badges);
      li.appendChild(top);

      // Subtarefas com recuo visual claro e coração individual
      if (Array.isArray(item.subtasks) && item.subtasks.length > 0) {
        const subList = document.createElement("ul");
        subList.className = "subtasks-list";

        for (const sub of item.subtasks) {
          const subLi = document.createElement("li");
          subLi.className = "subtask-item";
          if (sub.completed) subLi.classList.add("is-completed");

          if (!item.archived) {
            const subHeart = createHeartButton(
              Boolean(sub.completed),
              sub.completed ? `Desfazer conclusão de ${sub.title}` : `Concluir ${sub.title}`,
              () => {
                sub.completed = !sub.completed;
                item.updatedAtMs = Date.now();
                saveReminders();
                refreshReminderDueStates(Date.now());
              }
            );
            subLi.appendChild(subHeart);
          }

          const subTitle = document.createElement("span");
          subTitle.className = "subtask-title";
          subTitle.textContent = sub.title;
          subLi.appendChild(subTitle);

          if (!item.archived) {
            const removeSubBtn = document.createElement("button");
            removeSubBtn.type = "button";
            removeSubBtn.className = "subtask-remove-btn";
            removeSubBtn.setAttribute("aria-label", `Remover subtarefa ${sub.title}`);
            removeSubBtn.title = "Remover subtarefa";
            removeSubBtn.textContent = "×";
            removeSubBtn.addEventListener("click", () => {
              item.subtasks = item.subtasks.filter((s) => s.id !== sub.id);
              item.updatedAtMs = Date.now();
              saveReminders();
              renderRemindersList(Date.now());
            });
            subLi.appendChild(removeSubBtn);
          }

          subList.appendChild(subLi);
        }
        li.appendChild(subList);
      }

      // Formulário inline para adicionar subtarefa
      if (!item.archived && state.addingSubtaskForId === item.id) {
        const subForm = document.createElement("form");
        subForm.className = "subtask-add-form";

        const subInput = document.createElement("input");
        subInput.type = "text";
        subInput.className = "field-input";
        subInput.maxLength = 100;
        subInput.placeholder = "Nova subtarefa...";
        subInput.required = true;

        const addSubSubmit = document.createElement("button");
        addSubSubmit.type = "submit";
        addSubSubmit.className = "primary-btn";
        addSubSubmit.textContent = "Adicionar";

        const cancelSubBtn = document.createElement("button");
        cancelSubBtn.type = "button";
        cancelSubBtn.className = "secondary-btn";
        cancelSubBtn.textContent = "Cancelar";
        cancelSubBtn.addEventListener("click", () => {
          state.addingSubtaskForId = null;
          renderRemindersList(Date.now());
        });

        subForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const text = subInput.value.trim();
          if (!text) return;
          if (!Array.isArray(item.subtasks)) item.subtasks = [];
          item.subtasks.push({
            id: generateId("sub"),
            title: text,
            completed: false
          });
          item.updatedAtMs = Date.now();
          state.addingSubtaskForId = null;
          saveReminders();
          renderRemindersList(Date.now());
        });

        subForm.appendChild(subInput);
        subForm.appendChild(addSubSubmit);
        subForm.appendChild(cancelSubBtn);
        li.appendChild(subForm);
        window.requestAnimationFrame(() => subInput.focus());
      }

      const actions = document.createElement("div");
      actions.className = "reminder-item-actions";

      if (!item.archived) {
        const addSubBtn = document.createElement("button");
        addSubBtn.type = "button";
        addSubBtn.className = "item-action-btn";
        addSubBtn.textContent = "+ Subtarefa";
        addSubBtn.addEventListener("click", () => {
          state.addingSubtaskForId = state.addingSubtaskForId === item.id ? null : item.id;
          renderRemindersList(Date.now());
        });
        actions.appendChild(addSubBtn);

        if (!item.completed) {
          const postponeBtn = document.createElement("button");
          postponeBtn.type = "button";
          postponeBtn.className = "item-action-btn";
          postponeBtn.textContent = "Adiar para amanhã";
          postponeBtn.addEventListener("click", () => postponeTaskToTomorrow(item));
          actions.appendChild(postponeBtn);
        }

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "item-action-btn";
        editBtn.textContent = "Editar";
        editBtn.addEventListener("click", () => openReminderForm(item));
        actions.appendChild(editBtn);

        const archiveBtn = document.createElement("button");
        archiveBtn.type = "button";
        archiveBtn.className = "item-action-btn";
        archiveBtn.textContent = "Arquivar";
        archiveBtn.addEventListener("click", () => {
          item.archived = true;
          item.updatedAtMs = Date.now();
          if (state.confirmDeleteId === item.id) state.confirmDeleteId = null;
          if (state.addingSubtaskForId === item.id) state.addingSubtaskForId = null;
          saveReminders();
          refreshReminderDueStates(Date.now());
        });
        actions.appendChild(archiveBtn);
      } else {
        const restoreBtn = document.createElement("button");
        restoreBtn.type = "button";
        restoreBtn.className = "item-action-btn";
        restoreBtn.textContent = "Restaurar";
        restoreBtn.addEventListener("click", () => {
          item.archived = false;
          item.updatedAtMs = Date.now();
          saveReminders();
          refreshReminderDueStates(Date.now());
        });
        actions.appendChild(restoreBtn);
      }

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "item-action-btn danger";
      deleteBtn.textContent = "Excluir";
      deleteBtn.addEventListener("click", () => {
        state.confirmDeleteId = state.confirmDeleteId === item.id ? null : item.id;
        renderRemindersList(Date.now());
      });
      actions.appendChild(deleteBtn);

      li.appendChild(actions);

      if (state.confirmDeleteId === item.id) {
        const confirmBar = document.createElement("div");
        confirmBar.className = "delete-confirm-bar";

        const confirmText = document.createElement("span");
        confirmText.textContent = "Excluir permanentemente esta tarefa?";

        const confirmBtns = document.createElement("div");
        confirmBtns.className = "delete-confirm-actions";

        const yesBtn = document.createElement("button");
        yesBtn.type = "button";
        yesBtn.className = "item-action-btn danger";
        yesBtn.textContent = "Confirmar";
        yesBtn.addEventListener("click", () => {
          state.reminders = state.reminders.filter((r) => r.id !== item.id);
          state.confirmDeleteId = null;
          saveReminders();
          refreshReminderDueStates(Date.now());
        });

        const noBtn = document.createElement("button");
        noBtn.type = "button";
        noBtn.className = "item-action-btn";
        noBtn.textContent = "Cancelar";
        noBtn.addEventListener("click", () => {
          state.confirmDeleteId = null;
          renderRemindersList(Date.now());
        });

        confirmBtns.appendChild(yesBtn);
        confirmBtns.appendChild(noBtn);
        confirmBar.appendChild(confirmText);
        confirmBar.appendChild(confirmBtns);
        li.appendChild(confirmBar);
      }

      el.remindersList.appendChild(li);
    }
  }

  function refreshReminderDueStates(nowMs) {
    renderTaskProgress(nowMs);
    renderRemindersSummary(nowMs);
    if (state.remindersExpanded) {
      renderRemindersList(nowMs);
    }
  }

  function openReminderForm(itemToEdit) {
    el.reminderFormError.hidden = true;
    el.reminderFormError.textContent = "";

    if (itemToEdit) {
      const parts = getZonedParts(itemToEdit.dueAtMs, state.timezone);
      state.editingReminderId = itemToEdit.id;
      el.reminderFormHeading.textContent = "Editar tarefa";
      el.reminderTitleInput.value = itemToEdit.title;
      el.reminderDescInput.value = itemToEdit.description || "";
      el.reminderDateInput.value = parts.dateKey;
      el.reminderTimeInput.value = parts.timeKey;
    } else {
      const nowParts = getZonedParts(Date.now(), state.timezone);
      state.editingReminderId = null;
      el.reminderFormHeading.textContent = "Nova tarefa";
      el.reminderTitleInput.value = "";
      el.reminderDescInput.value = "";
      el.reminderDateInput.value = nowParts.dateKey;
      el.reminderTimeInput.value = nowParts.timeKey;
    }

    el.reminderForm.hidden = false;
    el.reminderTitleInput.focus();
  }

  function closeReminderForm() {
    state.editingReminderId = null;
    el.reminderForm.hidden = true;
    el.reminderFormError.hidden = true;
  }

  // --- Player do Spotify ---
  function parseSpotifyInput(rawInput) {
    const value = (rawInput || "").trim();
    if (!value) {
      return { ok: false, error: "Cole um link compartilhável do Spotify antes de salvar." };
    }

    // URI direto: spotify:track:...
    const uriMatch = /^spotify:(track|album|playlist|artist|show|episode):([A-Za-z0-9]+)$/i.exec(value);
    if (uriMatch) {
      const type = uriMatch[1].toLowerCase();
      const id = uriMatch[2];
      return {
        ok: true,
        type,
        id,
        canonicalUrl: `https://open.spotify.com/${type}/${id}`
      };
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(value.startsWith("http") ? value : `https://${value}`);
    } catch (_) {
      return {
        ok: false,
        error: "Endereço inválido. Cole uma URL completa do Spotify (open.spotify.com/...)."
      };
    }

    const host = parsedUrl.hostname.toLowerCase();
    if (host === "spotify.link" || host === "spoti.fi") {
      return {
        ok: false,
        error:
          "Links encurtados (spotify.link) não podem ser validados aqui. Abra no Spotify e copie o link completo (open.spotify.com/...)."
      };
    }

    if (host !== "open.spotify.com" && host !== "play.spotify.com") {
      return {
        ok: false,
        error: "Link inválido. Utilize um endereço oficial de open.spotify.com."
      };
    }

    const segments = parsedUrl.pathname.split("/").filter(Boolean);
    if (segments[0] && /^intl-[a-z-]+$/i.test(segments[0])) {
      segments.shift();
    }
    if (segments[0] && segments[0].toLowerCase() === "embed") {
      segments.shift();
    }

    const type = (segments[0] || "").toLowerCase();
    const id = segments[1] || "";
    const allowedTypes = ["track", "album", "playlist", "artist", "show", "episode"];

    if (!allowedTypes.includes(type) || !/^[A-Za-z0-9]{10,40}$/.test(id)) {
      return {
        ok: false,
        error:
          "Tipo de link não suportado. Cole o link de uma faixa, álbum, playlist, artista, podcast ou episódio."
      };
    }

    return {
      ok: true,
      type,
      id,
      canonicalUrl: `https://open.spotify.com/${type}/${id}`
    };
  }

  async function validateSpotifyViaOEmbed(canonicalUrl) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await window.fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`,
        { signal: controller.signal }
      );
      if (response.status === 404 || response.status === 400) {
        return {
          ok: false,
          error: "Conteúdo do Spotify indisponível ou não encontrado para incorporação."
        };
      }
      if (!response.ok) {
        return {
          ok: false,
          error: `Não foi possível validar o conteúdo do Spotify (código ${response.status}).`
        };
      }
      const data = await response.json();
      if (!data || !data.html) {
        return {
          ok: false,
          error: "Este conteúdo do Spotify não possui suporte à incorporação oficial."
        };
      }
      return {
        ok: true,
        title: data.title || "Conteúdo do Spotify",
        thumbnailUrl: data.thumbnail_url || ""
      };
    } catch (err) {
      if (err && err.name === "AbortError") {
        return {
          ok: false,
          error: "Tempo esgotado ao validar o link do Spotify. Verifique sua conexão e tente novamente."
        };
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return {
          ok: false,
          error: "Sem conexão no momento para validar o link do Spotify."
        };
      }
      return {
        ok: false,
        error:
          "Não foi possível carregar este conteúdo do Spotify. Confira se o link está público e correto, ou tente novamente."
      };
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  function getSpotifyEmbedHeight(type) {
    return type === "track" || type === "episode" ? 152 : 352;
  }

  function updateSpotifyPlayButtonUi() {
    const canControl = Boolean(state.spotify && state.spotifyControllerReady && !state.spotifyApiFailed);
    el.spotifyPlayToggle.hidden = !canControl;
    if (!canControl) return;

    el.spotifyIconPlay.toggleAttribute("hidden", state.spotifyPlaying);
    el.spotifyIconPause.toggleAttribute("hidden", !state.spotifyPlaying);
    el.spotifyPlayToggle.setAttribute(
      "aria-label",
      state.spotifyPlaying ? "Pausar no Spotify" : "Reproduzir no Spotify"
    );
    el.spotifyPlayToggle.title = state.spotifyPlaying ? "Pausar" : "Reproduzir";
  }

  function mountFallbackSpotifyIframe(spotifyData) {
    state.spotifyController = null;
    state.spotifyControllerReady = false;
    state.spotifyPlaying = false;
    updateSpotifyPlayButtonUi();

    el.spotifyEmbedSlot.innerHTML = "";
    const iframe = document.createElement("iframe");
    iframe.src = `https://open.spotify.com/embed/${spotifyData.type}/${spotifyData.id}?utm_source=generator`;
    iframe.height = String(getSpotifyEmbedHeight(spotifyData.type));
    iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    iframe.loading = "lazy";
    iframe.title = `${spotifyData.title} — Player oficial do Spotify`;
    iframe.addEventListener("error", () => {
      el.spotifyEmbedStatus.textContent =
        "Não foi possível carregar o player incorporado aqui. Use Abrir no Spotify.";
      el.spotifyEmbedStatus.hidden = false;
    });
    el.spotifyEmbedSlot.appendChild(iframe);
  }

  function syncSpotifyEmbed(spotifyData) {
    if (!spotifyData) {
      if (state.spotifyController && typeof state.spotifyController.destroy === "function") {
        try {
          state.spotifyController.destroy();
        } catch (_) {
          // ignora erro ao destruir
        }
      }
      state.spotifyController = null;
      state.spotifyControllerReady = false;
      state.spotifyPlaying = false;
      el.spotifyEmbedSlot.innerHTML = "";
      el.spotifyEmbedStatus.hidden = true;
      updateSpotifyPlayButtonUi();
      return;
    }

    const uri = `spotify:${spotifyData.type}:${spotifyData.id}`;
    el.spotifyEmbedStatus.hidden = true;

    if (state.spotifyIframeApi && !state.spotifyApiFailed) {
      if (state.spotifyController && typeof state.spotifyController.loadUri === "function") {
        state.spotifyPlaying = false;
        updateSpotifyPlayButtonUi();
        state.spotifyController.loadUri(uri);
        return;
      }

      el.spotifyEmbedSlot.innerHTML = "";
      const target = document.createElement("div");
      el.spotifyEmbedSlot.appendChild(target);

      try {
        state.spotifyIframeApi.createController(
          target,
          {
            uri,
            width: "100%",
            height: getSpotifyEmbedHeight(spotifyData.type)
          },
          (controller) => {
            state.spotifyController = controller;
            controller.addListener("ready", () => {
              state.spotifyControllerReady = true;
              updateSpotifyPlayButtonUi();
            });
            controller.addListener("playback_update", (e) => {
              if (e && e.data && typeof e.data.isPaused === "boolean") {
                state.spotifyPlaying = !e.data.isPaused;
                updateSpotifyPlayButtonUi();
              }
            });
          }
        );
      } catch (_) {
        state.spotifyApiFailed = true;
        mountFallbackSpotifyIframe(spotifyData);
      }
      return;
    }

    mountFallbackSpotifyIframe(spotifyData);
  }

  function renderSpotifyCard() {
    const data = state.spotify;
    el.spotifyCard.classList.toggle("is-expanded", state.spotifyExpanded);
    el.spotifyExpandToggle.setAttribute("aria-expanded", String(state.spotifyExpanded));
    el.spotifyExpandedArea.setAttribute("aria-hidden", String(!state.spotifyExpanded));

    if (!data) {
      el.spotifyTitle.textContent = "Nenhum link salvo";
      el.spotifySubtitle.textContent = "Adicione uma faixa, álbum ou playlist";
      el.spotifyCoverImg.hidden = true;
      el.spotifyCoverImg.removeAttribute("src");
      el.spotifyCoverPlaceholder.hidden = false;
      el.spotifyEmptyCta.hidden = false;
      el.spotifyExpandedActions.hidden = true;
      el.spotifyPlayToggle.hidden = true;
      el.spotifyEmbedStatus.hidden = false;
      el.spotifyEmbedStatus.textContent =
        "Nenhum link do Spotify salvo ainda. Cole um link compartilhável para abrir o player oficial.";
      return;
    }

    el.spotifyTitle.textContent = data.title || "Conteúdo do Spotify";
    el.spotifySubtitle.textContent = data.subtitle || SPOTIFY_TYPE_LABELS[data.type] || "Spotify";

    if (data.thumbnailUrl) {
      el.spotifyCoverImg.src = data.thumbnailUrl;
      el.spotifyCoverImg.alt = `Capa de ${data.title}`;
      el.spotifyCoverImg.hidden = false;
      el.spotifyCoverPlaceholder.hidden = true;
    } else {
      el.spotifyCoverImg.hidden = true;
      el.spotifyCoverPlaceholder.hidden = false;
    }

    el.spotifyEmptyCta.hidden = true;
    el.spotifyExpandedActions.hidden = false;
    el.spotifyOpenExternal.href = data.url;
    updateSpotifyPlayButtonUi();
  }

  function openSpotifyLinkForm() {
    el.spotifyLinkForm.hidden = false;
    el.spotifyLinkToggle.setAttribute("aria-expanded", "true");
    el.spotifyUrlInput.value = state.spotify ? state.spotify.url : "";
    el.spotifyLinkFeedback.textContent =
      "Aceita faixas, álbuns, playlists, artistas, podcasts e episódios.";
    el.spotifyLinkFeedback.className = "field-hint";
    el.spotifyUrlInput.focus();
  }

  function closeSpotifyLinkForm() {
    el.spotifyLinkForm.hidden = true;
    el.spotifyLinkToggle.setAttribute("aria-expanded", "false");
    el.spotifyLinkFeedback.textContent = "";
    el.spotifyLinkFeedback.className = "field-hint";
  }

  function initSpotifyIframeApi() {
    window.onSpotifyIframeApiReady = (IFrameAPI) => {
      state.spotifyIframeApi = IFrameAPI;
      state.spotifyApiFailed = false;
      if (state.spotify) {
        syncSpotifyEmbed(state.spotify);
      }
    };

    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    script.onerror = () => {
      state.spotifyApiFailed = true;
      if (state.spotify) {
        mountFallbackSpotifyIframe(state.spotify);
      }
    };
    document.head.appendChild(script);

    // Se a API demorar ou estiver bloqueada, garante fallback no embed direto
    window.setTimeout(() => {
      if (!state.spotifyIframeApi && !state.spotifyApiFailed) {
        state.spotifyApiFailed = true;
        if (state.spotify && el.spotifyEmbedSlot.childElementCount === 0) {
          mountFallbackSpotifyIframe(state.spotify);
        }
      }
    }, 5000);
  }

  // --- Eventos de Interface ---
  function bindEvents() {
    // Configurações (Globo)
    el.settingsToggle.addEventListener("click", () => {
      const opening = el.settingsDrawer.hidden;
      el.settingsDrawer.hidden = !opening;
      el.settingsToggle.setAttribute("aria-expanded", String(opening));
    });

    el.settingsCloseBtn.addEventListener("click", () => {
      el.settingsDrawer.hidden = true;
      el.settingsToggle.setAttribute("aria-expanded", "false");
    });

    // Tamanho do widget (Pequeno, Médio, Grande, Personalizado)
    for (const btn of el.sizeButtons) {
      btn.addEventListener("click", () => {
        const chosenSize = btn.dataset.size;
        if (!VALID_SIZES.includes(chosenSize)) return;
        applyWidgetSize(chosenSize, state.customWidth, state.customHeight);
        saveWidgetSize();
      });
    }

    const handleCustomDimensionInput = () => {
      const rawW = Number(el.customWidthInput.value);
      const rawH = Number(el.customHeightInput.value);
      if (!Number.isFinite(rawW) || !Number.isFinite(rawH)) return;
      applyWidgetSize("custom", rawW, rawH);
      saveWidgetSize();
    };
    el.customWidthInput.addEventListener("input", handleCustomDimensionInput);
    el.customHeightInput.addEventListener("input", handleCustomDimensionInput);

    // Fuso horário
    el.timezoneSelect.addEventListener("change", () => {
      const chosen = el.timezoneSelect.value;
      if (!isValidTimeZone(chosen)) return;
      state.timezone = chosen;
      storageSet(STORAGE_KEYS.timezone, chosen);
      el.timezoneFeedback.textContent = `Fuso horário atualizado para ${chosen}.`;
      updateClockAndDueStates();
    });

    // Personalizar cores
    el.colorsToggleBtn.addEventListener("click", () => {
      const opening = el.paletteEditor.hidden;
      el.paletteEditor.hidden = !opening;
      el.colorsToggleBtn.setAttribute("aria-expanded", String(opening));
      if (opening) {
        state.draftPalette = { ...state.savedPalette };
        syncPaletteInputsFromDraft();
        el.paletteFeedback.textContent = "";
      }
    });

    el.paletteResetBtn.addEventListener("click", () => {
      state.draftPalette = { ...DEFAULT_PALETTE };
      syncPaletteInputsFromDraft();
      applyPaletteToDom(state.draftPalette);
      el.paletteFeedback.textContent =
        "Cores originais aplicadas na prévia. Clique em Salvar paleta para confirmar.";
    });

    el.paletteCancelBtn.addEventListener("click", () => {
      state.draftPalette = { ...state.savedPalette };
      syncPaletteInputsFromDraft();
      applyPaletteToDom(state.savedPalette);
      el.paletteFeedback.textContent = "Alterações descartadas. Última paleta salva mantida.";
    });

    el.paletteSaveBtn.addEventListener("click", () => {
      if (state.invalidHexKeys.size > 0) {
        el.paletteFeedback.textContent =
          "Corrija os códigos HEX inválidos destacados antes de salvar.";
        return;
      }
      state.savedPalette = { ...state.draftPalette };
      applyPaletteToDom(state.savedPalette);
      const saved = storageSet(STORAGE_KEYS.palette, state.savedPalette);
      el.paletteFeedback.textContent = saved
        ? "Paleta salva com sucesso."
        : "Paleta aplicada nesta sessão (armazenamento local bloqueado).";
    });

    // Spotify
    el.spotifyExpandToggle.addEventListener("click", () => {
      state.spotifyExpanded = !state.spotifyExpanded;
      renderSpotifyCard();
    });

    el.spotifyLinkToggle.addEventListener("click", () => {
      if (el.spotifyLinkForm.hidden) {
        openSpotifyLinkForm();
      } else {
        closeSpotifyLinkForm();
      }
    });

    el.spotifyEmptyCta.addEventListener("click", openSpotifyLinkForm);
    el.spotifyChangeLinkBtn.addEventListener("click", openSpotifyLinkForm);
    el.spotifyCancelLinkBtn.addEventListener("click", closeSpotifyLinkForm);

    el.spotifyRemoveLinkBtn.addEventListener("click", () => {
      state.spotify = null;
      storageRemove(STORAGE_KEYS.spotify);
      syncSpotifyEmbed(null);
      renderSpotifyCard();
      closeSpotifyLinkForm();
    });

    el.spotifyPlayToggle.addEventListener("click", () => {
      if (state.spotifyController && state.spotifyControllerReady) {
        state.spotifyController.togglePlay();
      }
    });

    el.spotifyLinkForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const parsed = parseSpotifyInput(el.spotifyUrlInput.value);
      if (!parsed.ok) {
        el.spotifyLinkFeedback.textContent = parsed.error;
        el.spotifyLinkFeedback.className = "field-error";
        return;
      }

      el.spotifySaveBtn.disabled = true;
      el.spotifyLinkFeedback.textContent = "Validando link do Spotify...";
      el.spotifyLinkFeedback.className = "field-hint";

      const result = await validateSpotifyViaOEmbed(parsed.canonicalUrl);
      el.spotifySaveBtn.disabled = false;

      if (!result.ok) {
        el.spotifyLinkFeedback.textContent = result.error;
        el.spotifyLinkFeedback.className = "field-error";
        return;
      }

      const newSpotifyData = {
        url: parsed.canonicalUrl,
        type: parsed.type,
        id: parsed.id,
        title: result.title,
        subtitle: SPOTIFY_TYPE_LABELS[parsed.type] || "Spotify",
        thumbnailUrl: result.thumbnailUrl
      };

      state.spotify = newSpotifyData;
      storageSet(STORAGE_KEYS.spotify, newSpotifyData);
      renderSpotifyCard();
      syncSpotifyEmbed(newSpotifyData);
      closeSpotifyLinkForm();
    });

    // Lembretes
    const toggleRemindersDrawer = () => {
      state.remindersExpanded = !state.remindersExpanded;
      el.remindersExpandedArea.hidden = !state.remindersExpanded;
      el.remindersToggleBtn.setAttribute("aria-expanded", String(state.remindersExpanded));
      if (state.remindersExpanded) {
        renderRemindersList(Date.now());
      }
    };

    el.remindersToggleBtn.addEventListener("click", toggleRemindersDrawer);
    el.remindersCollapseBtn.addEventListener("click", () => {
      state.remindersExpanded = false;
      el.remindersExpandedArea.hidden = true;
      el.remindersToggleBtn.setAttribute("aria-expanded", "false");
    });

    el.reminderNewBtn.addEventListener("click", () => {
      if (el.reminderForm.hidden || state.editingReminderId !== null) {
        openReminderForm(null);
      } else {
        closeReminderForm();
      }
    });

    el.reminderCancelBtn.addEventListener("click", closeReminderForm);

    el.reminderForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = el.reminderTitleInput.value.trim();
      const description = el.reminderDescInput.value.trim();
      const dateVal = el.reminderDateInput.value;
      const timeVal = el.reminderTimeInput.value;

      if (!title) {
        el.reminderFormError.textContent = "Informe um título para o lembrete.";
        el.reminderFormError.hidden = false;
        el.reminderTitleInput.focus();
        return;
      }

      const dueAtMs = zonedDateTimeToUtcMs(dateVal, timeVal, state.timezone);
      if (dueAtMs === null) {
        el.reminderFormError.textContent = "Informe uma data e um horário válidos.";
        el.reminderFormError.hidden = false;
        return;
      }

      const nowMs = Date.now();
      if (state.editingReminderId) {
        const existing = state.reminders.find((r) => r.id === state.editingReminderId);
        if (existing) {
          existing.title = title;
          existing.description = description;
          existing.dueAtMs = dueAtMs;
          existing.postponed = false;
          existing.updatedAtMs = nowMs;
        }
      } else {
        state.reminders.push({
          id: generateId("rem"),
          title,
          description,
          dueAtMs,
          completed: false,
          completedAtMs: null,
          postponed: false,
          archived: false,
          subtasks: [],
          createdAtMs: nowMs,
          updatedAtMs: nowMs
        });
      }

      saveReminders();
      closeReminderForm();

      // Muda para aba coerente caso seja futuro e não esteja visível em Hoje
      const todayKey = getZonedParts(nowMs, state.timezone).dateKey;
      const itemKey = getZonedParts(dueAtMs, state.timezone).dateKey;
      if (itemKey > todayKey && state.activeReminderTab === "archived") {
        setActiveReminderTab("upcoming");
      } else if (itemKey <= todayKey && state.activeReminderTab === "archived") {
        setActiveReminderTab("today");
      }

      refreshReminderDueStates(nowMs);
    });

    for (const btn of el.tabButtons) {
      btn.addEventListener("click", () => {
        setActiveReminderTab(btn.dataset.tab || "today");
      });
    }

    // Recalcular hora, data e vencimentos ao voltar para a página
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        updateClockAndDueStates();
      }
    });
    window.addEventListener("focus", updateClockAndDueStates);
    window.addEventListener("pageshow", updateClockAndDueStates);
  }

  function clampDimension(val, min, max, fallback) {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, Math.round(val)));
  }

  function applyWidgetSize(size, customW, customH) {
    const safeSize = VALID_SIZES.includes(size) ? size : DEFAULT_SIZE;
    const width = clampDimension(Number(customW), 240, 900, state.customWidth || DEFAULT_CUSTOM_WIDTH);
    const height = clampDimension(Number(customH), 320, 1200, state.customHeight || DEFAULT_CUSTOM_HEIGHT);

    state.size = safeSize;
    state.customWidth = width;
    state.customHeight = height;

    el.widgetPanel.dataset.size = safeSize;
    el.customSizeFields.hidden = safeSize !== "custom";
    if (document.activeElement !== el.customWidthInput) {
      el.customWidthInput.value = String(width);
    }
    if (document.activeElement !== el.customHeightInput) {
      el.customHeightInput.value = String(height);
    }

    if (safeSize === "custom") {
      el.widgetPanel.style.setProperty("--widget-custom-width", `${width}px`);
      el.widgetPanel.style.setProperty("--widget-custom-height", `${height}px`);
    } else {
      el.widgetPanel.style.removeProperty("--widget-custom-width");
      el.widgetPanel.style.removeProperty("--widget-custom-height");
    }

    for (const btn of el.sizeButtons) {
      const isActive = btn.dataset.size === safeSize;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-checked", String(isActive));
    }
  }

  function saveWidgetSize() {
    storageSet(STORAGE_KEYS.size, {
      mode: state.size,
      customWidth: state.customWidth,
      customHeight: state.customHeight
    });
  }

  function setActiveReminderTab(tabName) {
    state.activeReminderTab = tabName;
    for (const btn of el.tabButtons) {
      const isCurrent = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isCurrent);
      btn.setAttribute("aria-selected", String(isCurrent));
    }
    renderRemindersList(Date.now());
  }

  // --- Inicialização ---
  function init() {
    checkStorageAvailability();

    // Carregar tamanho
    const savedSize = storageGet(STORAGE_KEYS.size, DEFAULT_SIZE);
    if (savedSize && typeof savedSize === "object") {
      applyWidgetSize(savedSize.mode, savedSize.customWidth, savedSize.customHeight);
    } else {
      applyWidgetSize(savedSize, DEFAULT_CUSTOM_WIDTH, DEFAULT_CUSTOM_HEIGHT);
    }

    // Carregar fuso horário
    const savedTz = storageGet(STORAGE_KEYS.timezone, DEFAULT_TIMEZONE);
    state.timezone = isValidTimeZone(savedTz) ? savedTz : DEFAULT_TIMEZONE;
    el.timezoneSelect.value = state.timezone;

    // Carregar paleta
    const savedPalette = storageGet(STORAGE_KEYS.palette, null);
    if (savedPalette && typeof savedPalette === "object") {
      const merged = { ...DEFAULT_PALETTE };
      for (const field of PALETTE_FIELDS) {
        const norm = normalizeHex(savedPalette[field.key]);
        if (norm) merged[field.key] = norm;
      }
      state.savedPalette = merged;
      state.draftPalette = { ...merged };
    }
    applyPaletteToDom(state.savedPalette);
    renderPaletteFields();

    // Carregar lembretes
    state.reminders = loadReminders();
    const initialNow = Date.now();
    for (const item of state.reminders) {
      if (isReminderOverdue(item, initialNow)) {
        state.knownOverdueIds.add(item.id);
      }
    }

    // Carregar Spotify
    const savedSpotify = storageGet(STORAGE_KEYS.spotify, null);
    if (savedSpotify && savedSpotify.url && savedSpotify.type && savedSpotify.id) {
      state.spotify = savedSpotify;
    }
    renderSpotifyCard();
    initSpotifyIframeApi();
    if (state.spotify) {
      syncSpotifyEmbed(state.spotify);
    }

    bindEvents();
    updateClockAndDueStates();
    window.setInterval(updateClockAndDueStates, 1000);
  }

  init();
})();
