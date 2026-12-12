        (() => {
            'use strict';

            const sidebar = document.getElementById('sidebar');
            const content = document.getElementById('content');
            const toggleButton = document.getElementById('toggle-sidebar');
            const searchInput = document.getElementById('search-input');
            const searchButton = document.getElementById('search-button');
            const searchHistoryContainer = document.getElementById('search-history');
            const searchFeedback = document.getElementById('search-feedback');
            const searchFeedbackText = document.getElementById('search-feedback-text');
            const searchSuggestions = document.getElementById('search-suggestions');
            const clearSearchFilterButton = document.getElementById('clear-search-filter');
            const searchTabs = Array.from(document.querySelectorAll('#search-tabs button'));
            const navLinks = Array.from(document.querySelectorAll('#sidebar a[data-target], .nav-link[data-target]'));
            const columns = Array.from(document.querySelectorAll('.column'));
            const aboutModal = document.getElementById('about-modal');
            const announcement = document.getElementById('announcement');
            const contactModal = document.getElementById('contact-author-modal');
            const shortcutModal = document.getElementById('desktop-shortcut-modal');
            const settingsModal = document.getElementById('settings-modal');
            const gamesModal = document.getElementById('games-modal');
            const scrollTopBtn = document.getElementById('scroll-to-top');
            const commonRecommendationContainer = document.getElementById('common-recommendations');
            const commonRecommendationToggle = document.getElementById('common-recommendations-toggle');
            const feedbackForm = document.getElementById('feedback-form');
            const feedbackStatus = document.getElementById('feedback-status');
            const feedbackButton = document.querySelector('button[form="feedback-form"]');
            const aboutButtons = Array.from(document.querySelectorAll('.about-open'));
            const themeCycleButtons = Array.from(document.querySelectorAll('.theme-cycle'));
            const settingsButtons = Array.from(document.querySelectorAll('.settings-open'));
            const themeOptionButtons = Array.from(document.querySelectorAll('[data-theme-option]'));
            const paletteOptionButtons = Array.from(document.querySelectorAll('[data-palette-option]'));
            const backgroundOptionButtons = Array.from(document.querySelectorAll('[data-bg-option]'));
            const announcementKey = 'zz-nav-announcement-2026-07';
            const themeKey = 'zz-nav-theme-mode';
            const paletteKey = 'zz-nav-palette-mode';
            const backgroundKey = 'zz-nav-background-mode';
            const searchHistoryKey = 'zz-nav-search-history';
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
            const systemDarkMode = window.matchMedia('(prefers-color-scheme: dark)');
            const themeOrder = ['auto', 'light', 'dark'];
            const paletteOrder = ['rose', 'ocean', 'forest', 'violet', 'sunset', 'graphite', 'aurora', 'peach', 'mint'];
            const backgroundOrder = ['study', 'none', 'desk', 'sky', 'green', 'campus', 'peak', 'library', 'coast', 'window', 'notebook', 'nightdesk', 'mountain', 'forest', 'night', 'autumn', 'sunset', 'ocean', 'lantern', 'mist', 'ridge', 'starry', 'space', 'sunrise', 'meadow', 'custom'];
            const bgRotateModeKey = 'zz-nav-bg-rotate-mode';
            const dailyBgIndexKey = 'zz-nav-daily-bg-index';
            const dailyBgDateKey = 'zz-nav-daily-bg-date';
            const rotateBackgrounds = ['study', 'desk', 'sky', 'green', 'campus', 'peak', 'library', 'coast', 'window', 'notebook', 'nightdesk', 'mountain', 'forest', 'night', 'autumn', 'sunset', 'ocean', 'lantern', 'mist', 'ridge', 'starry', 'space', 'sunrise', 'meadow'];
            const weeklyBgIndexKey = 'zz-nav-weekly-bg-index';
            const weeklyBgWeekKey = 'zz-nav-weekly-bg-week';

            const emailConfig = {
                publicKey: 'ZqKUJXh-0iqkAEsVV',
                serviceId: 'service_ob2v3ek',
                templateId: 'template_klhycbc'
            };

            let activeEngine = searchTabs.find(tab => tab.classList.contains('active'))?.dataset.engine
                || searchTabs[0]?.dataset.engine
                || 'https://cn.bing.com/search?q=';
            let activeThemeChoice = 'auto';
            let activePaletteChoice = 'rose';
            let activeBackgroundChoice = 'peak';
            let searchHistoryItems = [];
            let suggestionItems = [];
            let activeSuggestionIndex = -1;
            let emailLoadPromise = null;
            let scrollSpyTicking = false;
            let scrollSaveTimer = 0;
            let currentActiveColumnId = null;
            let searchRecords = new WeakMap();
            const directoryByUrl = new Map();
            const groupCards = new Map();
            const labelOrder = new Intl.Collator('zh-Hans-CN');
            const compactLayout = window.matchMedia('(max-width: 980px)');
            const progressBar = CSS.supports('animation-timeline: scroll()') ? null : document.getElementById('reading-progress');
            let iconObserver;
            let systemThemeListenerBound = false;
            const modalTriggers = new WeakMap();
            const translate = (key, fallback) => typeof LangManager !== 'undefined' ? (LangManager.t(key) || fallback) : fallback;

            function iconHref(name) {
                return `#icon-${name}`;
            }

            function setSvgIcon(icon, name) {
                if (!icon) return;
                let use = icon.querySelector('use');
                if (!use) {
                    use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
                    icon.appendChild(use);
                }
                use.setAttribute('href', iconHref(name));
            }

            function createSvgIcon(name, extraClass = '') {
                const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                icon.classList.add('svg-icon');
                extraClass.split(/\s+/).filter(Boolean).forEach(className => icon.classList.add(className));
                icon.setAttribute('aria-hidden', 'true');
                icon.setAttribute('focusable', 'false');
                setSvgIcon(icon, name);
                return icon;
            }

            function ensureSvgIcon(container, name, extraClass = '') {
                let icon = container.querySelector('.svg-icon');
                if (!icon) {
                    icon = createSvgIcon(name, extraClass);
                    container.prepend(icon);
                } else {
                    extraClass.split(/\s+/).filter(Boolean).forEach(className => icon.classList.add(className));
                    setSvgIcon(icon, name);
                }
                return icon;
            }

            function svgIconMarkup(name, extraClass = '') {
                const className = ['svg-icon', ...extraClass.split(/\s+/).filter(Boolean)].join(' ');
                return `<svg class="${className}" aria-hidden="true" focusable="false"><use href="${iconHref(name)}"></use></svg>`;
            }

            function storageGet(key) {
                try {
                    return localStorage.getItem(key);
                } catch (error) {
                    return null;
                }
            }

            function storageSet(key, value) {
                try {
                    localStorage.setItem(key, value);
                } catch (error) {
                    // 隐私模式下可能禁用 localStorage，忽略即可。
                }
            }

            function storageRemove(key) {
                try {
                    localStorage.removeItem(key);
                } catch (error) {
                    // 隐私模式下可能禁用 localStorage，忽略即可。
                }
            }

            const SEARCH_HISTORY_LIMIT = 10;

            function loadSearchHistory() {
                try {
                    const parsed = JSON.parse(storageGet(searchHistoryKey) || '[]');
                    return Array.isArray(parsed)
                        ? parsed.filter(item => typeof item === 'string' && item.trim()).slice(0, SEARCH_HISTORY_LIMIT)
                        : [];
                } catch (error) {
                    return [];
                }
            }

            function saveSearchHistory() {
                storageSet(searchHistoryKey, JSON.stringify(searchHistoryItems.slice(0, SEARCH_HISTORY_LIMIT)));
            }

            function renderSearchHistory() {
                if (!searchHistoryContainer) {
                    return;
                }

                searchHistoryContainer.innerHTML = '';
                searchHistoryContainer.hidden = searchHistoryItems.length === 0;

                searchHistoryItems.forEach(term => {
                    const item = document.createElement('div');
                    item.className = 'search-token';

                    const textButton = document.createElement('button');
                    textButton.type = 'button';
                    textButton.className = 'search-token-text';
                    textButton.textContent = term;
                    textButton.title = term;
                    textButton.addEventListener('click', () => {
                        if (!searchInput) return;
                        searchInput.value = term;
                        filterCards();
                        searchInput.focus();
                    });

                    const removeButton = document.createElement('button');
                    removeButton.type = 'button';
                    removeButton.className = 'search-token-remove';
                    removeButton.setAttribute('aria-label', `删除搜索内容：${term}`);
                    removeButton.appendChild(createSvgIcon('x'));
                    removeButton.addEventListener('click', () => {
                        searchHistoryItems = searchHistoryItems.filter(item => item !== term);
                        saveSearchHistory();
                        renderSearchHistory();
                    });

                    const searchButton = document.createElement('button');
                    searchButton.type = 'button';
                    searchButton.className = 'search-token-search';
                    searchButton.setAttribute('aria-label', `搜索：${term}`);
                    searchButton.appendChild(createSvgIcon('search'));
                    searchButton.addEventListener('click', () => {
                        rememberSearchTerm(term);
                        openSearchTerm(term);
                    });

                    item.append(textButton, removeButton, searchButton);
                    searchHistoryContainer.appendChild(item);
                });

            }

            function rememberSearchTerm(term) {
                const normalized = term.trim().replace(/\s+/g, ' ');
                if (!normalized) return;

                searchHistoryItems = [
                    normalized,
                    ...searchHistoryItems.filter(item => item.toLowerCase() !== normalized.toLowerCase())
                ].slice(0, SEARCH_HISTORY_LIMIT);
                saveSearchHistory();
                renderSearchHistory();
            }

            function openSearchTerm(term) {
                const query = term.trim();
                if (!query) return;
                window.open(activeEngine + encodeURIComponent(query), '_blank', 'noopener');
            }

            // === 使用频率追踪 ===
            const CLICK_COUNT_KEY = 'zz-nav-click-counts';
            const COMMON_RECOMMENDATION_LIMIT = 10;
            const COMMON_RECOMMENDATION_EXPANDED_LIMIT = 20;
            const fixedCommonIdentifiers = new Set(Array.from(document.querySelectorAll('[data-common-pinned="true"]'), getCardIdentifier));
            const campusCardIdentifiers = new Set(Array.from(document.querySelectorAll('[data-campus] .card'), getCardIdentifier));
            const starterUrls = ['https://www.deepseek.com/', 'https://www.doubao.com/', 'https://www.kimi.com/',
                'https://www.cnki.net/', 'https://www.bilibili.com/', 'https://docs.qq.com/', 'https://github.com/', 'https://www.ilovepdf.com/zh-cn'];
            let showAllCommonRecommendations = false;

            function getClickCounts() {
                try {
                    const stored = JSON.parse(localStorage.getItem(CLICK_COUNT_KEY));
                    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
                    return Object.fromEntries(Object.entries(stored)
                        .map(([id, count]) => [id, Number(count)])
                        .filter(([, count]) => Number.isSafeInteger(count) && count > 0));
                } catch (e) {
                    return {};
                }
            }

            function saveClickCounts(counts) {
                try {
                    localStorage.setItem(CLICK_COUNT_KEY, JSON.stringify(counts));
                } catch (e) {}
            }

            function getCardIdentifier(card) {
                const nativeHref = card.getAttribute('href');
                if (nativeHref) return nativeHref;
                const urlMatch = (card.getAttribute('onclick') || '').match(/window\.open\('([^']+)'/);
                if (urlMatch) return urlMatch[1];
                const label = (card.textContent || '').trim().replace(/\s+/g, ' ');
                return label || '';
            }

            function getCardLabel(card) {
                const label = card.querySelector('.card-label')?.textContent || card.textContent || '';
                return label.trim().replace(/\s+/g, ' ');
            }

            function trackCardClick(card) {
                const id = getCardIdentifier(card);
                if (!id || isExcluded(id)) return false;
                const counts = getClickCounts();
                counts[id] = Math.min((counts[id] || 0) + 1, Number.MAX_SAFE_INTEGER);
                saveClickCounts(counts);
                return true;
            }

            function isExcluded(id) {
                return campusCardIdentifiers.has(id) || fixedCommonIdentifiers.has(id);
            }

            // 只对有记录的站点排序。新用户的常用入口逐个替换默认项，避免首次点击后整块收缩。
            function getFrequentRecommendationCards(counts, favorites) {
                const ranked = Object.keys(counts)
                    .filter(id => directoryByUrl.has(id) && !favorites.has(id) && !isExcluded(id))
                    .sort((a, b) => counts[b] - counts[a] ||
                        labelOrder.compare(searchRecord(directoryByUrl.get(a)).label, searchRecord(directoryByUrl.get(b)).label));
                for (const id of starterUrls) {
                    if (ranked.length + favorites.size >= starterUrls.length) break;
                    if (directoryByUrl.has(id) && !counts[id] && !favorites.has(id) && !isExcluded(id)) ranked.push(id);
                }
                return ranked;
            }

            function syncFrequentRecommendationIcon(sourceCard, clone, label) {
                const img = clone.querySelector('img');
                const sourceImg = sourceCard.querySelector('img');
                if (!img || !sourceImg) return;
                img.src = sourceImg.src || createFallbackIcon(label);
                delete img.dataset.fallbackApplied;
                img.alt = '';
                img.dataset.iconSrc = sourceImg.dataset.fallbackApplied ? '' : (sourceImg.dataset.iconSrc || '');
                img.addEventListener('error', () => applyFallbackIcon(img, label), { once: true });
                if (!img.dataset.iconSrc.startsWith('icons/')) iconObserver?.observe(img);
            }

            function updateCardClickCount(card, clickCount) {
                let badge = card.querySelector('.frequent-count');
                if (clickCount <= 0) { badge?.remove(); return; }
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'frequent-count';
                    badge.setAttribute('aria-hidden', 'true');
                    card.appendChild(badge);
                }
                if (badge.textContent !== String(clickCount)) badge.textContent = String(clickCount);
            }

            function createFrequentRecommendationCard(sourceCard, clickCount) {
                const clone = sourceCard.cloneNode(true);
                const label = getCardLabel(clone);
                clone.removeAttribute('id');
                clone.classList.remove('is-hidden');
                clone.classList.add('frequent-recommendation-card');
                clone.dataset.frequentClone = 'true';
                syncFrequentRecommendationIcon(sourceCard, clone, label);

                updateCardClickCount(clone, clickCount);
                clone.setAttribute('aria-label', label);
                return clone;
            }

            function renderCommonRecommendations() {
                const root = commonRecommendationContainer;
                if (!root) return;

                const counts = getClickCounts();
                const favorites = new Set(window.PersonalNav?.getFavoriteUrls() || []);
                const ranked = getFrequentRecommendationCards(counts, favorites);
                const hasMore = favorites.size + ranked.length > COMMON_RECOMMENDATION_LIMIT;
                if (!hasMore) showAllCommonRecommendations = false;
                const limit = showAllCommonRecommendations ? COMMON_RECOMMENDATION_EXPANDED_LIMIT : COMMON_RECOMMENDATION_LIMIT;
                const urls = [...favorites, ...ranked].slice(0, limit);
                const previous = new Map(Array.from(root.querySelectorAll('[data-frequent-clone]'), card => [getCardIdentifier(card), card]));

                // 复用已显示的卡片，只有排序改变才移动节点。两个固定入口始终留在最后。
                let before = root.firstElementChild;
                for (const id of urls) {
                    const source = directoryByUrl.get(id) || window.PersonalNav?.getSource(id);
                    if (!source) continue;
                    const count = isExcluded(id) ? 0 : counts[id] || 0;
                    let card = previous.get(id);
                    if (!card) {
                        card = createFrequentRecommendationCard(source, count);
                    } else {
                        previous.delete(id);
                        updateCardClickCount(card, count);
                    }
                    card.classList.toggle('favorite-card', favorites.has(id));
                    const entry = card.closest('.card-entry') || card;
                    if (entry !== before) root.insertBefore(entry, before);
                    before = entry.nextElementSibling;
                }
                previous.forEach(card => {
                    const image = card.querySelector('img');
                    if (image) iconObserver?.unobserve(image);
                    (card.closest('.card-entry') || card).remove();
                });
                window.PersonalNav?.syncRecommendations();
                if (document.body.classList.contains('searching')) filterCards(!searchSuggestions.hidden);
                if (commonRecommendationToggle) {
                    commonRecommendationToggle.hidden = !hasMore;
                    commonRecommendationToggle.setAttribute('aria-expanded', String(showAllCommonRecommendations));
                    commonRecommendationToggle.textContent = showAllCommonRecommendations
                        ? translate('refresh.collapseRecommendations', '收起至10个网站')
                        : translate('refresh.expandRecommendations', '展开至20个网站');
                }
            }

            function initEmailService() {
                if (window.__zzNavEmailReady) {
                    return true;
                }

                if (!window.emailjs?.init) {
                    return false;
                }

                try {
                    window.emailjs.init(emailConfig.publicKey);
                    window.__zzNavEmailReady = true;
                    return true;
                } catch (error) {
                    console.warn('EmailJS 初始化失败:', error);
                    return false;
                }
            }

            function loadEmailServiceFallback() {
                if (window.emailjs?.send) {
                    return Promise.resolve(initEmailService());
                }

                if (emailLoadPromise) {
                    return emailLoadPromise;
                }

                emailLoadPromise = new Promise(resolve => {
                    let settled = false;
                    const finish = ok => {
                        if (!settled) {
                            settled = true;
                            resolve(ok);
                        }
                    };
                    const script = document.createElement('script');
                    script.src = 'https://unpkg.com/@emailjs/browser@3/dist/email.min.js';
                    script.async = true;
                    script.onload = () => finish(initEmailService());
                    script.onerror = () => finish(false);
                    document.head.appendChild(script);
                    window.setTimeout(() => finish(initEmailService()), 3500);
                });

                return emailLoadPromise;
            }

            async function ensureEmailService() {
                if (initEmailService()) {
                    return true;
                }

                await new Promise(resolve => window.setTimeout(resolve, 160));
                if (initEmailService()) {
                    return true;
                }

                return loadEmailServiceFallback();
            }

            function updateSidebarToggle() {
                if (!toggleButton || !sidebar) {
                    return;
                }

                const isHidden = sidebar.classList.contains('hidden');
                const label = isHidden ? '展开侧边导航' : '收起侧边导航';
                toggleButton.setAttribute('aria-label', label);
                toggleButton.setAttribute('aria-expanded', String(!isHidden));
                toggleButton.title = label;
                ensureSvgIcon(toggleButton, isHidden ? 'angle-right' : 'angle-left');
            }

            function resolveTheme(choice) {
                return choice === 'dark' || (choice === 'auto' && systemDarkMode.matches) ? 'dark' : 'light';
            }

            function themeLabel(choice) {
                const labels = {
                    auto: '自动',
                    light: '白天',
                    dark: '黑夜'
                };
                return labels[choice] || labels.auto;
            }

            function themeIcon(choice, resolved) {
                if (choice === 'auto') {
                    return 'wand-magic-sparkles';
                }
                return resolved === 'dark' ? 'moon' : 'sun';
            }

            function applyTheme(choice = 'auto', shouldSave = true) {
                activeThemeChoice = themeOrder.includes(choice) ? choice : 'auto';
                const resolved = resolveTheme(activeThemeChoice);

                document.documentElement.dataset.theme = resolved;
                document.documentElement.dataset.themeChoice = activeThemeChoice;

                if (shouldSave) {
                    storageSet(themeKey, activeThemeChoice);
                }

                themeCycleButtons.forEach(button => {
                    ensureSvgIcon(button, themeIcon(activeThemeChoice, resolved));
                    button.setAttribute('aria-label', `当前${themeLabel(activeThemeChoice)}模式，点击切换主题`);
                    button.title = `当前${themeLabel(activeThemeChoice)}模式`;
                    var label = button.querySelector('.sidebar-label');
                    if (label) label.textContent = themeLabel(activeThemeChoice);
                });

                themeOptionButtons.forEach(button => {
                    const isActive = button.dataset.themeOption === activeThemeChoice;
                    button.classList.toggle('active', isActive);
                    button.setAttribute('aria-pressed', String(isActive));
                });
            }

            function cycleTheme() {
                const currentIndex = themeOrder.indexOf(activeThemeChoice);
                const nextChoice = themeOrder[(currentIndex + 1 + themeOrder.length) % themeOrder.length];
                applyTheme(nextChoice);
            }

            function initTheme() {
                applyTheme(storageGet(themeKey) || 'auto', false);
                if (systemThemeListenerBound) return;
                systemThemeListenerBound = true;
                systemDarkMode.addEventListener('change', () => {
                    if (activeThemeChoice === 'auto') {
                        applyTheme('auto', false);
                    }
                });
            }

            function applyPalette(choice = 'rose', shouldSave = true) {
                activePaletteChoice = paletteOrder.includes(choice) ? choice : 'rose';
                document.documentElement.dataset.palette = activePaletteChoice;

                if (shouldSave) {
                    storageSet(paletteKey, activePaletteChoice);
                }

                paletteOptionButtons.forEach(button => {
                    const isActive = button.dataset.paletteOption === activePaletteChoice;
                    button.classList.toggle('active', isActive);
                    button.setAttribute('aria-pressed', String(isActive));
                });
            }

            function applyBackground(choice = 'peak', shouldSave = true) {
                activeBackgroundChoice = backgroundOrder.includes(choice) ? choice : 'peak';
                document.documentElement.dataset.bg = activeBackgroundChoice;

                if (shouldSave) {
                    storageSet(backgroundKey, activeBackgroundChoice);
                }

                backgroundOptionButtons.forEach(button => {
                    const isActive = button.dataset.bgOption === activeBackgroundChoice;
                    button.classList.toggle('active', isActive);
                    button.setAttribute('aria-pressed', String(isActive));
                });
                window.WallpaperLibrary?.syncActive();
            }

            function todayString() {
                const d = new Date();
                return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            }

            function getWeekId() {
                const d = new Date();
                const jan1 = new Date(d.getFullYear(), 0, 1);
                const days = Math.floor((d - jan1) / 86400000);
                return `${d.getFullYear()}-W${String(Math.ceil((days + jan1.getDay() + 1) / 7)).padStart(2, '0')}`;
            }

            function getBgRotateMode() {
                const old = storageGet('zz-nav-auto-rotate');
                if (old === '1') return 'daily';
                if (old === '0') return 'fixed';
                return storageGet(bgRotateModeKey) || 'fixed';
            }

            function setBgRotateMode(mode) {
                storageSet(bgRotateModeKey, mode);
                storageRemove('zz-nav-auto-rotate');
                const sel = document.getElementById('bg-rotate-mode');
                if (sel) sel.value = mode;
            }

            function advanceBgByMode() {
                const mode = getBgRotateMode();
                if (mode === 'fixed') return;

                if (mode === 'refresh') {
                    const idx = Math.floor(Math.random() * rotateBackgrounds.length);
                    applyBackground(rotateBackgrounds[idx], false);
                    return;
                }

                if (mode === 'daily') {
                    const lastDate = storageGet(dailyBgDateKey) || '';
                    const today = todayString();
                    if (lastDate === today) {
                        const savedIdx = parseInt(storageGet(dailyBgIndexKey), 10);
                        if (!isNaN(savedIdx) && rotateBackgrounds[savedIdx]) {
                            applyBackground(rotateBackgrounds[savedIdx], false);
                        }
                        return;
                    }
                    const lastIdx = parseInt(storageGet(dailyBgIndexKey), 10);
                    const nextIdx = isNaN(lastIdx) ? 0 : (lastIdx + 1) % rotateBackgrounds.length;
                    storageSet(dailyBgIndexKey, String(nextIdx));
                    storageSet(dailyBgDateKey, today);
                    applyBackground(rotateBackgrounds[nextIdx], false);
                    return;
                }

                if (mode === 'weekly') {
                    const currentWeek = getWeekId();
                    const savedWeek = storageGet(weeklyBgWeekKey) || '';
                    if (savedWeek === currentWeek) {
                        const savedIdx = parseInt(storageGet(weeklyBgIndexKey), 10);
                        if (!isNaN(savedIdx) && rotateBackgrounds[savedIdx]) {
                            applyBackground(rotateBackgrounds[savedIdx], false);
                        }
                        return;
                    }
                    const lastIdx = parseInt(storageGet(weeklyBgIndexKey), 10);
                    const nextIdx = isNaN(lastIdx) ? 0 : (lastIdx + 1) % rotateBackgrounds.length;
                    storageSet(weeklyBgIndexKey, String(nextIdx));
                    storageSet(weeklyBgWeekKey, currentWeek);
                    applyBackground(rotateBackgrounds[nextIdx], false);
                }
            }

            function setCustomBackground(dataUrl) {
                if (!dataUrl) {
                    document.documentElement.style.setProperty('--custom-background-image', 'none');
                    delete document.documentElement.dataset.hasCustomBg;
                    return;
                }

                document.documentElement.style.setProperty('--custom-background-image', `url("${dataUrl}")`);
                document.documentElement.dataset.hasCustomBg = 'true';
            }

            function handleCustomBackground(file) {
                if (!file) return;
                if (window.WallpaperLibrary) { window.WallpaperLibrary.add(file); return; }
                const reader = new FileReader();
                reader.onload = function(e) {
                    const dataUrl = e.target.result;
                    storageSet('zz-nav-custom-bg', dataUrl);
                    setCustomBackground(dataUrl);
                    applyBackground('custom');
                };
                reader.readAsDataURL(file);
            }

            function initDisplayPreferences() {
                initTheme();
                applyPalette(storageGet(paletteKey) || 'rose', false);
                var customBg = storageGet('zz-nav-custom-bg');
                setCustomBackground(customBg);
                // 保留显式选择的无壁纸与窗边模式，初次访问才采用默认山峰。
                const savedBg = storageGet(backgroundKey);
                applyBackground(savedBg || (customBg ? 'custom' : 'peak'), false);
                var sel = document.getElementById('bg-rotate-mode');
                if (sel) sel.value = getBgRotateMode();
                window.setTimeout(advanceBgByMode, 1000);
            }

            function activeColumn() {
                return document.querySelector('.column.active:not(.is-filtered-out)')
                    || columns.find(column => !column.classList.contains('is-filtered-out'))
                    || document.getElementById('offen-links')
                    || columns[0];
            }

            function getSubColumns(column) {
                if (!column) {
                    return [];
                }

                return Array.from(column.querySelectorAll(':scope > .sub-column'));
            }

            function getTabLabel(subColumn, index, moduleName) {
                const headingText = subColumn.querySelector('h3')?.textContent || '';
                let label = headingText.trim().replace(/\s+/g, ' ') || `分组 ${index + 1}`;
                if (moduleName) {
                    if (label.startsWith(moduleName)) {
                        label = label.slice(moduleName.length).trim();
                    } else if (label.endsWith(moduleName)) {
                        label = label.slice(0, -moduleName.length).trim();
                    }
                }
                return label || `分组 ${index + 1}`;
            }

            function setActiveSubColumn(column, subColumnId) {
                const subColumns = getSubColumns(column);
                if (!column || !subColumns.length) {
                    return;
                }

                const target = subColumns.find(group => group.id === subColumnId) || subColumns[0];

                column.querySelectorAll('.module-tab').forEach(tab => {
                    const isActive = tab.dataset.subTarget === target.id;
                    tab.classList.toggle('active', isActive);
                    tab.setAttribute('aria-selected', String(isActive));
                    tab.tabIndex = isActive ? 0 : -1;
                });

                subColumns.forEach(group => {
                    const isActive = group === target;
                    group.classList.toggle('is-tab-hidden', !isActive);
                    group.setAttribute('aria-hidden', String(!isActive));
                });
            }

            function restoreModuleTabs() {
                columns.forEach(column => {
                    const activeTab = column.querySelector('.module-tab.active');
                    if (activeTab) {
                        setActiveSubColumn(column, activeTab.dataset.subTarget);
                    }
                });
                if (typeof restoreCampusTabs === 'function') restoreCampusTabs();
            }

            // 校园服务内部分组（学校网站 / 校园工具）
            let restoreCampusTabs = null;

            function setupCampusTabs() {
                const tablist = document.querySelector('#offen-links .campus-tabs');
                if (!tablist) return;
                const tabs = Array.from(tablist.querySelectorAll('.campus-tab'));
                const panels = Array.from(document.querySelectorAll('#offen-links .sub-column[data-campus]'));
                if (tabs.length < 2 || panels.length < tabs.length) return;

                const campusTabKey = 'zz-nav-campus-tab';
                function activate(index, save = true) {
                    if (save) storageSet(campusTabKey, String(index));
                    tabs.forEach((tab, i) => {
                        const isActive = i === index;
                        tab.classList.toggle('active', isActive);
                        tab.setAttribute('aria-selected', String(isActive));
                        tab.tabIndex = isActive ? 0 : -1;
                    });
                    panels.forEach((panel, i) => {
                        const isHidden = i !== index;
                        panel.classList.toggle('is-tab-hidden', isHidden);
                        panel.setAttribute('aria-hidden', String(isHidden));
                    });
                }

                tabs.forEach((tab, i) => {
                    const count = panels[i].querySelectorAll('a.card').length;
                    tab.dataset.count = String(count);
                    tab.tabIndex = i === 0 ? 0 : -1;
                    tab.addEventListener('click', () => activate(i));
                });
                tablist.addEventListener('keydown', event => {
                    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                    event.preventDefault();
                    let index = tabs.findIndex(tab => tab.classList.contains('active'));
                    index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
                        : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
                    tabs[index].focus();
                    tabs[index].click();
                });

                restoreCampusTabs = () => {
                    const activeIndex = Math.max(0, tabs.findIndex(tab => tab.classList.contains('active')));
                    activate(activeIndex, false);
                };
                const saved = Number(storageGet(campusTabKey));
                activate(tabs[saved] ? saved : 0, false);
            }

            function setupModuleTabs() {
                columns.forEach(column => {
                    const subColumns = getSubColumns(column);
                    if (subColumns.length <= 1 || column.hasAttribute('data-no-tabs') || column.querySelector(':scope > .module-tabs')) {
                        return;
                    }

                    const tabs = document.createElement('div');
                    tabs.className = 'module-tabs';
                    tabs.setAttribute('role', 'tablist');
                    tabs.setAttribute('aria-label', '模块分组');

                    const navLink = document.querySelector(`#sidebar a[data-target="${column.id}"]`);
                    const moduleName = navLink ? navLink.textContent.trim() : '';
                    subColumns.forEach((subColumn, index) => {
                        if (!subColumn.id) {
                            subColumn.id = `${column.id || 'module'}-sub-${index + 1}`;
                        }

                        const tab = document.createElement('button');
                        tab.type = 'button';
                        tab.className = 'module-tab';
                        tab.dataset.subTarget = subColumn.id;
                        tab.textContent = getTabLabel(subColumn, index, moduleName);
                        tab.id = `${subColumn.id}-tab`;
                        tab.setAttribute('role', 'tab');
                        tab.setAttribute('aria-controls', subColumn.id);
                        tab.addEventListener('click', () => setActiveSubColumn(column, subColumn.id));

                        subColumn.setAttribute('aria-labelledby', tab.id);
                        subColumn.setAttribute('role', 'tabpanel');
                        subColumn.setAttribute('tabindex', '0');
                        tabs.appendChild(tab);
                    });

                    tabs.addEventListener('keydown', event => {
                        const buttons = Array.from(tabs.querySelectorAll('[role=tab]'));
                        let index = buttons.indexOf(document.activeElement);
                        if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                        event.preventDefault();
                        index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
                        buttons[index].click();
                        buttons[index].focus();
                    });
                    column.insertBefore(tabs, subColumns[0]);
                    setActiveSubColumn(column, subColumns[0].id);
                });
            }

            function resetColumnFilters(column) {
                if (!column) {
                    return;
                }

                column.classList.remove('search-empty', 'is-filtered-out');
                column.querySelectorAll('.card.is-hidden').forEach(card => card.classList.remove('is-hidden'));
                for (const group of getSubColumns(column)) {
                    group.classList.remove('is-empty');
                    group.removeAttribute('aria-hidden');
                }
            }

            function setSearchFeedback(query, matchCount, moduleCount) {
                if (!searchFeedback) return;

                const isSearching = Boolean(query);
                searchFeedback.hidden = !isSearching;
                searchFeedback.classList.toggle('is-empty', isSearching && matchCount === 0);

                if (!searchFeedbackText) return;

                if (!isSearching) {
                    searchFeedbackText.textContent = '';
                    return;
                }

                searchFeedbackText.textContent = matchCount > 0
                    ? LangManager.tReplace('search.resultFound', { count: matchCount, modules: moduleCount })
                    : LangManager.tReplace('search.noResult', { query });
            }

            // 名称、站点地址和规范化搜索词只读取一次，输入和推荐排序都使用同一份记录。
            function searchRecord(card, label) {
                const cached = searchRecords.get(card);
                if (cached) return cached;
                label ??= getCardLabel(card);
                const { labelOrig, tooltip, tooltipOrig } = card.dataset;
                const url = getCardIdentifier(card);
                const pinyin = window.SEARCH_INDEX || {};
                const terms = [label, labelOrig, tooltip, tooltipOrig, url,
                    pinyin[labelOrig || label]].join(' ').toLowerCase().replace(/\s+/g, '');
                const record = { label, url, name: label.toLowerCase().replace(/\s+/g, ''), terms };
                searchRecords.set(card, record);
                return record;
            }

            function getCardCategory(card) {
                const group = card.closest('.sub-column');
                if (!group) return '';
                const heading = group.querySelector('h3 [data-i18n]') || group.querySelector('h3');
                return heading ? heading.textContent.trim() : '';
            }

            function appendHighlighted(container, text, query) {
                const needle = (query || '').trim().toLowerCase();
                if (!needle) { container.textContent = text; return; }
                const lower = text.toLowerCase();
                const at = lower.indexOf(needle);
                if (at === -1) { container.textContent = text; return; }
                container.append(
                    document.createTextNode(text.slice(0, at)),
                    Object.assign(document.createElement('mark'), {
                        className: 'suggestion-match', textContent: text.slice(at, at + needle.length)
                    }),
                    document.createTextNode(text.slice(at + needle.length))
                );
            }

            function closeSuggestions() {
                searchSuggestions.hidden = true;
                searchInput.setAttribute('aria-expanded', 'false');
                searchInput.removeAttribute('aria-activedescendant');
                activeSuggestionIndex = -1;
                suggestionItems = [];
            }

            function renderSuggestions(cards, query) {
                if (!searchSuggestions) return;
                closeSuggestions();
                searchSuggestions.replaceChildren();
                if (!query || !cards.length) return;

                const favorites = new Set(window.PersonalNav?.getFavoriteUrls() || []);
                // 完整名称、开头、名称片段、说明或拼音依次排列，同一档优先展示收藏。
                const groups = Array.from({ length: 4 }, () => ({ starred: [], other: [] }));
                const needle = query.toLowerCase().replace(/\s+/g, '');
                for (const card of cards) {
                    const { name, url } = searchRecord(card);
                    const rank = name === needle ? 0 : name.startsWith(needle) ? 1 : name.includes(needle) ? 2 : 3;
                    const bucket = favorites.has(url) ? groups[rank].starred : groups[rank].other;
                    if (bucket.length < 8) bucket.push(card);
                }
                const suggestions = groups.flatMap(group => group.starred.concat(group.other)).slice(0, 8);
                const fragment = document.createDocumentFragment();
                for (const [i, card] of suggestions.entries()) {
                    const { label, url } = searchRecord(card);
                    const category = getCardCategory(card);
                    const item = document.createElement('button');
                    item.type = 'button';
                    item.className = 'search-suggestion';
                    item.setAttribute('role', 'option');
                    item.setAttribute('aria-selected', 'false');
                    item.id = 'suggestion-' + i;
                    item.tabIndex = -1;
                    item.dataset.url = url;
                    const img = document.createElement('img');
                    const source = card.querySelector('img');
                    img.alt = '';
                    img.width = img.height = 22;
                    img.referrerPolicy = 'no-referrer';
                    img.addEventListener('error', () => applyFallbackIcon(img, label), { once: true });
                    const icon = source?.getAttribute('src');
                    img.src = icon && icon !== 'site-placeholder.svg' ? icon : createFallbackIcon(label);

                    const name = document.createElement('span');
                    name.className = 'suggestion-name';
                    appendHighlighted(name, label, query);

                    const badge = document.createElement('span');
                    badge.className = 'suggestion-category';
                    badge.textContent = category;

                    const arrow = document.createElement('span');
                    arrow.className = 'suggestion-arrow';
                    arrow.setAttribute('aria-hidden', 'true');
                    arrow.textContent = '↵';

                    item.append(img, name);
                    if (favorites.has(item.dataset.url)) item.append(createSvgIcon('star', 'suggestion-star'));
                    item.append(badge, arrow);
                    item.addEventListener('click', () => {
                        rememberSearchTerm(query);
                        const tracked = trackCardClick(card);
                        window.open(item.dataset.url, '_blank', 'noopener');
                        searchInput.value = '';
                        clearSearchFilter();
                        if (tracked) renderCommonRecommendations();
                    });
                    item.addEventListener('mousedown', event => event.preventDefault());
                    fragment.appendChild(item);
                    suggestionItems.push(item);
                }
                searchSuggestions.append(fragment);
                searchSuggestions.hidden = false;
                searchInput.setAttribute('aria-expanded', 'true');
            }

            function setActiveSuggestion(index) {
                if (!suggestionItems.length) return;
                activeSuggestionIndex = (index + suggestionItems.length) % suggestionItems.length;
                searchInput.setAttribute('aria-activedescendant', suggestionItems[activeSuggestionIndex].id);
                suggestionItems.forEach((item, i) => {
                    const active = i === activeSuggestionIndex;
                    item.classList.toggle('is-active', active);
                    item.setAttribute('aria-selected', String(active));
                    if (active) item.scrollIntoView({ block: 'nearest' });
                });
            }

            function clearSearchFilter() {
                document.body.classList.remove('searching', 'search-has-results', 'search-no-results');
                columns.forEach(resetColumnFilters);
                navLinks.forEach(link => link.classList.remove('search-filtered-out'));
                setSearchFeedback('', 0, 0);
                renderSuggestions([], '');
                restoreModuleTabs();
                requestActiveSectionUpdate();
            }

            function filterCards(showSuggestions = true) {
                const rawQuery = searchInput?.value.trim() || '';
                const query = rawQuery.toLowerCase().replace(/\s+/g, '');
                if (!query) {
                    clearSearchFilter();
                    return;
                }

                const matchedUrls = new Set();
                const matchedColumns = [];
                const matchedCards = [];
                document.body.classList.add('searching');

                for (const column of columns) {
                    const before = matchedCards.length;
                    for (const group of getSubColumns(column)) {
                        // 常用推荐仅搜索自定义网址和固定项。其余站点在原分类中显示一次。
                        const common = group === commonRecommendationContainer.parentElement;
                        const cards = common ? group.querySelectorAll('a.card') : groupCards.get(group);
                        const start = matchedCards.length;
                        for (const card of cards) {
                            const { terms, url: id } = searchRecord(card);
                            if (!terms.includes(query)) continue;
                            if (matchedUrls.has(id) || (common && card.dataset.frequentClone && directoryByUrl.has(id))) continue;
                            matchedUrls.add(id);
                            matchedCards.push(card);
                        }
                        // 完全不匹配的分组一次隐藏，跳过其中数十张卡片的样式更新。
                        const found = matchedCards.length > start;
                        if (found) {
                            const hits = new Set(matchedCards.slice(start));
                            for (const card of cards) card.classList.toggle('is-hidden', !hits.has(card));
                        }
                        group.classList.toggle('is-empty', !found);
                        if (group.ariaHidden !== String(!found)) group.setAttribute('aria-hidden', String(!found));
                    }
                    const found = matchedCards.length !== before;
                    column.classList.toggle('is-filtered-out', !found);
                    if (found) matchedColumns.push(column);
                }

                navLinks.forEach(link => {
                    const target = document.getElementById(link.dataset.target);
                    link.classList.toggle('search-filtered-out', Boolean(target?.classList.contains('is-filtered-out')));
                });
                document.body.classList.toggle('search-has-results', matchedCards.length > 0);
                document.body.classList.toggle('search-no-results', !matchedCards.length);
                setSearchFeedback(rawQuery, matchedCards.length, matchedColumns.length);
                if (showSuggestions) renderSuggestions(matchedCards, rawQuery);

                const active = document.querySelector('.column.active');
                if (matchedColumns.length && (!active || active.classList.contains('is-filtered-out'))) {
                    markActiveColumn(matchedColumns[0].id);
                }
            }

            function markActiveColumn(targetId) {
                const target = document.getElementById(targetId);
                if (!target) {
                    return;
                }
                if (currentActiveColumnId === targetId) return;
                currentActiveColumnId = targetId;

                columns.forEach(column => {
                    column.classList.toggle('active', column === target);
                });

                navLinks.forEach(link => {
                    const isActive = link.dataset.target === targetId;
                    link.classList.toggle('active', isActive);
                    if (isActive) link.setAttribute('aria-current', 'location');
                    else link.removeAttribute('aria-current');
                    if (isActive && compactLayout.matches && link.closest('header.nav-main') && !document.body.classList.contains('searching')) {
                        // 只滚动固定顶栏的横向列表，确保窄屏能看到当前分类。
                        requestAnimationFrame(() => {
                            const nav = link.parentElement;
                            const view = nav.getBoundingClientRect();
                            const item = link.getBoundingClientRect();
                            if (item.left < view.left) nav.scrollLeft += item.left - view.left;
                            else if (item.right > view.right) nav.scrollLeft += item.right - view.right;
                        });
                    }
                });
            }

            function smoothScrollTo(target) {
                if (reducedMotion.matches) {
                    target.scrollIntoView({ block: 'start' });
                    return;
                }
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }

            function setActiveColumn(targetId, shouldScroll = true) {
                const target = document.getElementById(targetId);
                if (!target) {
                    return;
                }

                markActiveColumn(targetId);

                if (shouldScroll) {
                    smoothScrollTo(target);
                }
            }

            function updateActiveSectionFromScroll() {
                const threshold = Math.min(window.innerHeight * 0.35, 260);
                let current;
                for (const column of columns) {
                    if (column.classList.contains('is-filtered-out')) continue;
                    if (current && column.getBoundingClientRect().top > threshold) break;
                    current = column;
                }
                // 旧浏览器仅更新进度条自身，避免修改整页继承的 CSS 变量。
                if (progressBar) {
                    const max = document.documentElement.scrollHeight - window.innerHeight;
                    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
                    progressBar.style.transform = 'scaleX(' + progress + ')';
                }
                updateScrollButton();
                if (current) markActiveColumn(current.id);
            }

            function requestActiveSectionUpdate() {
                if (scrollSpyTicking) {
                    return;
                }

                scrollSpyTicking = true;
                window.requestAnimationFrame(() => {
                    scrollSpyTicking = false;
                    updateActiveSectionFromScroll();
                });
            }

            function performExternalSearch() {
                const query = searchInput?.value.trim() || '';

                if (!query) {
                    searchInput?.focus();
                    return;
                }

                rememberSearchTerm(query);
                openSearchTerm(query);
                searchInput.value = '';
                filterCards();
            }

            function hasOpenModal() {
                return [aboutModal, announcement, contactModal, shortcutModal, settingsModal, gamesModal].some(modal => modal?.classList.contains('show'));
            }

            function lockPageScroll() {
                if (document.body.classList.contains('modal-open')) {
                    return;
                }

                document.body.classList.add('modal-open');
            }

            function unlockPageScroll() {
                document.body.classList.remove('modal-open');
            }

            function showModal(modal) {
                if (!modal) {
                    return;
                }

                modalTriggers.set(modal, document.activeElement);
                const title = modal.querySelector('.title');
                if (title) { title.id = `${modal.id}-title`; modal.setAttribute('aria-labelledby', title.id); }
                lockPageScroll();
                modal.style.display = modal.classList.contains('utility-modal') ? 'grid' : 'block';
                modal.setAttribute('role', 'dialog');
                modal.setAttribute('aria-modal', 'true');
                requestAnimationFrame(() => { modal.classList.add('show'); modal.querySelector('.modal-close')?.focus(); });
            }

            function hideModal(modal) {
                if (!modal) {
                    return;
                }

                modal.classList.remove('show');
                modalTriggers.get(modal)?.focus();
                window.setTimeout(() => {
                    modal.style.display = 'none';
                    if (!hasOpenModal()) {
                        unlockPageScroll();
                    }
                }, reducedMotion.matches ? 0 : 180);
            }

            function closeAnnouncement(remember = true) {
                if (remember) {
                    storageSet(announcementKey, 'seen');
                }
                hideModal(announcement);
            }

            function openAboutModal() {
                showModal(aboutModal);
                window.setTimeout(() => aboutModal?.querySelector('.modal-close')?.focus(), 80);
            }

            function closeAboutModal() {
                hideModal(aboutModal);
            }

            function openContactModal() {
                showModal(contactModal);
            }

            function closeContactModal() {
                hideModal(contactModal);
            }

            function openSettingsModal(section) {
                window.PersonalNav?.selectSection(typeof section === 'string' ? section : section?.currentTarget?.dataset.openSettings);
                showModal(settingsModal);
                window.setTimeout(() => settingsModal?.querySelector('[data-settings-tab][aria-selected="true"]')?.focus(), 80);
            }

            function closeSettingsModal() {
                hideModal(settingsModal);
            }

            function openGamesModal() {
                showModal(gamesModal);
                window.setTimeout(() => gamesModal?.querySelector('.modal-close')?.focus(), 80);
            }

            function closeGamesModal() {
                hideModal(gamesModal);
            }

            function setFeedbackStatus(message, type = 'neutral') {
                if (!feedbackStatus) {
                    return;
                }

                const colors = {
                    neutral: 'var(--text-light)',
                    success: '#067647',
                    error: '#b42318'
                };

                feedbackStatus.textContent = message;
                feedbackStatus.style.color = colors[type] || colors.neutral;
            }

            async function sendFeedback() {
                const message = document.getElementById('message')?.value.trim() || '';
                const fromName = document.getElementById('from_name')?.value.trim() || '匿名用户';
                const replyTo = document.getElementById('reply_to')?.value.trim()
                    || `no-reply@${location.hostname || 'local.zz-nav'}`;
                const originalButtonHtml = `${svgIconMarkup('paper-plane', 'feedback-button-icon')} 发送反馈`;

                if (!message) {
                    setFeedbackStatus('请先填写反馈内容。', 'error');
                    document.getElementById('message')?.focus();
                    return;
                }

                const emailReady = await ensureEmailService();
                if (!emailReady || !window.emailjs?.send) {
                    setFeedbackStatus('邮件服务加载失败，请检查网络或浏览器拦截后再试。', 'error');
                    return;
                }

                if (feedbackButton) {
                    feedbackButton.disabled = true;
                    feedbackButton.innerHTML = `${svgIconMarkup('spinner', 'feedback-button-icon icon-spin')} 发送中...`;
                }
                setFeedbackStatus('正在发送反馈...', 'neutral');

                try {
                    await window.emailjs.send(emailConfig.serviceId, emailConfig.templateId, {
                        message,
                        from_name: fromName,
                        reply_to: replyTo,
                        page_url: location.href
                    }, emailConfig.publicKey);
                    feedbackForm?.reset();
                    setFeedbackStatus('反馈已发送，感谢你的建议。', 'success');
                    window.setTimeout(closeContactModal, 800);
                } catch (error) {
                    console.error('邮件发送失败:', error);
                    setFeedbackStatus(`发送失败：${error?.text || '请检查网络连接后重试。'}`, 'error');
                } finally {
                    if (feedbackButton) {
                        feedbackButton.disabled = false;
                        feedbackButton.innerHTML = originalButtonHtml;
                    }
                }
            }

            function scrollToTop() {
                window.scrollTo({
                    top: 0,
                    behavior: reducedMotion.matches ? 'auto' : 'smooth'
                });
            }

            function createDesktopShortcut() {
                const localNote = document.getElementById('shortcut-local-note');
                if (localNote) localNote.hidden = location.protocol !== 'file:';
                const status = document.getElementById('shortcut-download-status');
                if (status) status.textContent = '';
                const downloadLabel = document.querySelector('#download-desktop-shortcut span');
                if (downloadLabel) downloadLabel.textContent = translate('shortcut.download', '下载快捷方式');
                showModal(shortcutModal);
            }

            function closeDesktopShortcutModal() {
                hideModal(shortcutModal);
            }

            function downloadDesktopShortcut() {
                const shortcutUrl = location.href;
                const fallbackName = '知径导航';
                const pageTitle = (document.title || fallbackName).replace(/\s*-\s*.*/, '').trim();
                const shortcutName = (pageTitle || fallbackName).replace(/[\\/:*?"<>|]/g, '');
                const shortcutContent = [
                    '[InternetShortcut]',
                    `URL=${shortcutUrl}`,
                    ''
                ].join('\r\n');
                const blob = new Blob([shortcutContent], { type: 'application/internet-shortcut' });
                const objectUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');

                link.href = objectUrl;
                link.download = `${shortcutName}.url`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
                const status = document.getElementById('shortcut-download-status');
                if (status) status.textContent = translate('shortcut.downloadStarted', '下载已发起，将文件移到桌面即可使用。');
                const downloadLabel = document.querySelector('#download-desktop-shortcut span');
                if (downloadLabel) downloadLabel.textContent = translate('shortcut.downloadAgain', '再次下载');
            }

            function updateScrollButton() {
                if (!scrollTopBtn) {
                    return;
                }

                const display = window.scrollY > 320 ? 'flex' : 'none';
                if (scrollTopBtn.style.display !== display) scrollTopBtn.style.display = display;
            }

            // 未单独保存日期时沿用原版目标；两侧展示与设置使用同一份日期。
            function getCountdownTarget(prefix) {
                const defaults = prefix === 'cd1' ? { month: 11, day: 22 } : { month: 11, day: 1 };
                const rawMonth = storageGet(`zz-nav-${prefix}-month`);
                const rawDay = storageGet(`zz-nav-${prefix}-day`);
                const storedMonth = rawMonth === null || rawMonth.trim() === '' ? NaN : Number(rawMonth);
                const storedDay = rawDay === null || rawDay.trim() === '' ? NaN : Number(rawDay);
                const month = Number.isInteger(storedMonth) && storedMonth >= 0 && storedMonth <= 11 ? storedMonth : defaults.month;
                const maxDay = new Date(2000, month + 1, 0).getDate();
                const day = Number.isInteger(storedDay) && storedDay >= 1 && storedDay <= maxDay ? storedDay : Math.min(defaults.day, maxDay);
                return { month, day };
            }

            function updateCountdown() {
                const now = new Date();
                now.setHours(0, 0, 0, 0);

                const getDaysInMonth = (year, monthIndex) => new Date(year, monthIndex + 1, 0).getDate();
                const getValidCountdownDate = (year, monthIndex, day) => {
                    if (day > getDaysInMonth(year, monthIndex)) {
                        return null;
                    }
                    return new Date(year, monthIndex, day);
                };
                const getDaysLeft = (monthIndex, day) => {
                    let year = now.getFullYear();
                    let target = getValidCountdownDate(year, monthIndex, day);
                    while (!target || now > target) {
                        year += 1;
                        target = getValidCountdownDate(year, monthIndex, day);
                    }
                    return Math.max(0, Math.round((Date.UTC(target.getFullYear(), monthIndex, day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000));
                };

                var kaoyan = document.getElementById('kaoyan');
                var kaogong = document.getElementById('kaogong');

                const target1 = getCountdownTarget('cd1');
                const target2 = getCountdownTarget('cd2');
                if (kaoyan) kaoyan.textContent = getDaysLeft(target1.month, target1.day);
                if (kaogong) kaogong.textContent = getDaysLeft(target2.month, target2.day);
                [target1, target2].forEach((target, index) => {
                    const container = document.querySelectorAll('.countdown-container')[index];
                    if (!container) return;
                    const prefix = index === 0 ? 'cd1' : 'cd2';
                    const isDefault = storageGet(`zz-nav-${prefix}-month`) === null && storageGet(`zz-nav-${prefix}-day`) === null;
                    const isEnglish = typeof LangManager !== 'undefined' && LangManager.getLang() === 'en';
                    container.title = isEnglish
                        ? `Target: ${target.month + 1}/${target.day}${isDefault ? ' (default, editable)' : ''}`
                        : `目标日期：${target.month + 1}月${target.day}日${isDefault ? '（默认，可修改）' : ''}`;
                });

                var cd1Label = document.querySelector('.countdown-container:first-child .countdown-days');
                var cd2Label = document.querySelector('.countdown-container:last-child .countdown-days');
                if (cd1Label) {
                    cd1Label.textContent = storageGet('zz-nav-cd1-name') || translate('countdown.exam', '自定义目标一');
                }
                if (cd2Label) {
                    cd2Label.textContent = storageGet('zz-nav-cd2-name') || translate('countdown.civil', '自定义目标二');
                }
            }

            function initCountdownSettings() {
                var openCustomSelect = null;

                function getDaysInMonth(monthIndex) {
                    return new Date(2000, monthIndex + 1, 0).getDate();
                }

                function clearOptions(select) {
                    while (select.firstChild) {
                        select.removeChild(select.firstChild);
                    }
                }

                function fillMonthOptions(monthSelect) {
                    clearOptions(monthSelect);
                    for (var i = 1; i <= 12; i++) {
                        monthSelect.appendChild(new Option(i + '月', String(i - 1)));
                    }
                }

                function fillDayOptions(daySelect, monthIndex, preferredDay) {
                    var dayCount = getDaysInMonth(monthIndex);
                    var safeDay = Math.min(Math.max(parseInt(preferredDay, 10) || 1, 1), dayCount);
                    clearOptions(daySelect);
                    for (var i = 1; i <= dayCount; i++) {
                        daySelect.appendChild(new Option(i + '日', String(i)));
                    }
                    daySelect.value = String(safeDay);
                    return safeDay;
                }

                function refreshCustomSelect(select) {
                    if (select && typeof select.customSelectRefresh === 'function') {
                        select.customSelectRefresh();
                    }
                }

                function closeCustomSelect() {
                    if (openCustomSelect) {
                        openCustomSelect.close();
                        openCustomSelect = null;
                    }
                }

                function handleCustomSelectScroll(event) {
                    if (event.target && event.target.closest && event.target.closest('.custom-select-menu')) {
                        return;
                    }
                    closeCustomSelect();
                }

                function enhanceCustomSelect(select) {
                    if (!select || select.customSelectRefresh) {
                        return;
                    }

                    var wrapper = document.createElement('div');
                    var button = document.createElement('button');
                    var menu = document.createElement('ul');
                    var menuId = select.id + '-menu';

                    wrapper.className = 'select-combobox';
                    button.type = 'button';
                    button.className = 'custom-select-trigger';
                    button.setAttribute('aria-haspopup', 'listbox');
                    button.setAttribute('aria-expanded', 'false');
                    button.setAttribute('aria-controls', menuId);
                    menu.className = 'custom-select-menu';
                    menu.id = menuId;
                    menu.setAttribute('role', 'listbox');
                    menu.hidden = true;

                    select.classList.add('native-select-proxy');
                    select.setAttribute('aria-hidden', 'true');
                    select.tabIndex = -1;
                    select.parentNode.insertBefore(wrapper, select);
                    wrapper.appendChild(select);
                    wrapper.appendChild(button);
                    document.body.appendChild(menu);

                    function syncButton() {
                        var option = select.options[select.selectedIndex];
                        button.textContent = option ? option.textContent : '';
                    }

                    function positionMenu() {
                        var rect = button.getBoundingClientRect();
                        var preferredMaxHeight = 184;
                        var viewportPadding = 8;
                        var spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
                        var spaceAbove = rect.top - viewportPadding;
                        var openAbove = spaceBelow < 132 && spaceAbove > spaceBelow;
                        var availableSpace = openAbove ? spaceAbove : spaceBelow;
                        var menuHeight = Math.max(112, Math.min(preferredMaxHeight, availableSpace));

                        menu.style.left = rect.left + 'px';
                        menu.style.width = rect.width + 'px';
                        menu.style.maxHeight = menuHeight + 'px';
                        menu.style.top = (openAbove ? rect.top - menuHeight - 6 : rect.bottom + 6) + 'px';
                    }

                    function buildMenu() {
                        menu.innerHTML = '';
                        Array.from(select.options).forEach(function(option) {
                            var item = document.createElement('li');
                            item.className = 'custom-select-option';
                            item.setAttribute('role', 'option');
                            item.setAttribute('data-value', option.value);
                            item.setAttribute('aria-selected', option.selected ? 'true' : 'false');
                            item.textContent = option.textContent;
                            if (option.selected) {
                                item.classList.add('active');
                            }
                            item.addEventListener('click', function() {
                                select.value = option.value;
                                select.dispatchEvent(new Event('change', { bubbles: true }));
                                closeCustomSelect();
                                button.focus();
                            });
                            menu.appendChild(item);
                        });
                    }

                    var api = {
                        close: function() {
                            menu.hidden = true;
                            button.setAttribute('aria-expanded', 'false');
                        }
                    };

                    function openMenu() {
                        if (openCustomSelect && openCustomSelect !== api) {
                            openCustomSelect.close();
                        }
                        buildMenu();
                        positionMenu();
                        menu.hidden = false;
                        button.setAttribute('aria-expanded', 'true');
                        openCustomSelect = api;
                        var selectedItem = menu.querySelector('[aria-selected="true"]');
                        if (selectedItem) {
                            selectedItem.scrollIntoView({ block: 'nearest' });
                        }
                    }

                    button.addEventListener('click', function(event) {
                        event.stopPropagation();
                        if (menu.hidden) {
                            openMenu();
                        } else {
                            closeCustomSelect();
                        }
                    });

                    button.addEventListener('keydown', function(event) {
                        if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openMenu();
                        } else if (event.key === 'Escape') {
                            closeCustomSelect();
                        }
                    });

                    select.addEventListener('change', function() {
                        syncButton();
                        buildMenu();
                    });

                    select.customSelectRefresh = function() {
                        syncButton();
                        buildMenu();
                    };

                    syncButton();
                    buildMenu();
                }

                document.querySelectorAll('.cd-date-row').forEach(function(row) {
                    var monthSelect = row.querySelector('select');
                    var daySelect = row.querySelectorAll('select')[1];
                    fillMonthOptions(monthSelect);
                    if (monthSelect && daySelect) {
                        monthSelect.addEventListener('change', function() {
                            var safeDay = fillDayOptions(daySelect, parseInt(monthSelect.value, 10), daySelect.value);
                            storageSet('zz-nav-' + daySelect.id, String(safeDay));
                            refreshCustomSelect(daySelect);
                        });
                    }
                });

                function loadOne(prefix, defaultName) {
                    const target = getCountdownTarget(prefix);
                    var nameEl = document.getElementById(prefix + '-name');
                    var monthEl = document.getElementById(prefix + '-month');
                    var dayEl = document.getElementById(prefix + '-day');
                    if (nameEl) nameEl.value = storageGet('zz-nav-' + prefix + '-name') || defaultName;
                    if (monthEl) monthEl.value = String(target.month);
                    if (dayEl) fillDayOptions(dayEl, target.month, target.day);
                }

                loadOne('cd1', translate('countdown.exam', '自定义目标一'));
                loadOne('cd2', translate('countdown.civil', '自定义目标二'));

                document.querySelectorAll('.countdown-setting-item select').forEach(enhanceCustomSelect);

                document.querySelectorAll('.countdown-setting-item input, .countdown-setting-item select').forEach(function(el) {
                    el.addEventListener('change', function() {
                        var id = this.id;
                        var key = 'zz-nav-' + id;
                        storageSet(key, this.value);
                        const item = this.closest('.countdown-setting-item');
                        item.querySelectorAll('input, select').forEach(field => storageSet('zz-nav-' + field.id, field.value));
                        updateCountdown();
                    });
                });

                document.addEventListener('click', closeCustomSelect);
                window.addEventListener('resize', closeCustomSelect);
                window.addEventListener('scroll', handleCustomSelectScroll, true);
            }

            function escapeSvgText(value) {
                return String(value)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;');
            }

            function hashText(value) {
                return Array.from(value || '知径').reduce((hash, char) => {
                    return (hash * 31 + char.codePointAt(0)) >>> 0;
                }, 7);
            }

            function createFallbackIcon(label) {
                const cleanLabel = (label || '网站').trim();
                const firstChar = Array.from(cleanLabel.replace(/\([^)]*\)|NEW|\s+/g, ''))[0] || '站';
                const hue = [335, 215, 165, 265][hashText(cleanLabel) % 4];
                const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><defs><linearGradient id="icon-tone" x2="1" y2="1"><stop stop-color="hsl(${hue} 66% 44%)"/><stop offset="1" stop-color="hsl(${hue + 24} 68% 38%)"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#icon-tone)"/><text x="32" y="41" text-anchor="middle" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="30" font-weight="650" fill="#fff">${escapeSvgText(firstChar)}</text></svg>`;

                return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
            }

            function applyFallbackIcon(img, label) {
                if (!img || img.dataset.fallbackApplied) {
                    return;
                }

                img.dataset.fallbackApplied = 'true';
                img.classList.add('fallback-icon');
                img.alt = '';
                img.src = createFallbackIcon(label);
            }

            function enhanceCards() {
                iconObserver = new IntersectionObserver(entries => {
                    entries.forEach(({ target: img, isIntersecting }) => {
                        if (!isIntersecting) return;
                        iconObserver.unobserve(img);
                        const src = img.dataset.iconSrc;
                        if (src && !img.dataset.fallbackApplied) {
                            img.src = src;
                        } else if (!src && (!img.hasAttribute('src') || img.getAttribute('src') === 'site-placeholder.svg')) {
                            applyFallbackIcon(img, getCardLabel(img.closest('.card')));
                        }
                    });
                }, { rootMargin: '160px' });
                document.querySelectorAll('.card').forEach(card => {
                    const textNodes = Array.from(card.childNodes).filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
                    const labelSpan = document.createElement('span');
                    labelSpan.className = 'card-label';
                    labelSpan.textContent = textNodes.map(node => node.textContent.trim()).join(' ');
                    card.appendChild(labelSpan);
                    textNodes.forEach(node => node.remove());
                    const label = labelSpan.textContent;
                    const { url: id } = searchRecord(card, label);
                    if (!directoryByUrl.has(id)) directoryByUrl.set(id, card);
                    card.setAttribute('aria-label', card.dataset.tooltip ? `${label}：${card.dataset.tooltip}` : label);
                    card.title = card.dataset.tooltip || label;
                    const detail = document.createElement('span');
                    detail.className = 'card-description';
                    try {
                        const url = new URL(card.getAttribute('href'), location.href);
                        detail.textContent = url.origin === location.origin ? translate('refresh.localTool', '本地工具') : url.hostname.replace(/^www\./, '');
                    } catch { detail.textContent = ''; }
                    card.appendChild(detail);
                    let img = card.querySelector('img');
                    if (!img) { img = document.createElement('img'); card.prepend(img); }
                    img.width = 32;
                    img.height = 32;
                    img.alt = '';
                    img.decoding = 'async';
                    img.referrerPolicy = 'no-referrer';
                    // 可视区域附近才加载图标，失败时再生成字形。
                    img.addEventListener('error', () => applyFallbackIcon(img, label), { once: true });
                    // 本地图标交给浏览器原生懒加载，隐藏标签里的工具也能直接在搜索联想中显示。
                    if (img.dataset.iconSrc?.startsWith('icons/')) img.src = img.dataset.iconSrc;
                    else iconObserver.observe(img);
                });
            }

            function setupDirectory() {
                const descriptions = {
                    'offen-links': ['refresh.recommendTitle', '常用与校园'],
                    'AI-links': ['refresh.aiTitle', 'AI 工作台'],
                    'resources-links': ['refresh.resourcesTitle', '资源与数据'],
                    'useful-links': ['refresh.learningTitle', '学习与成长'],
                    'papers-links': ['refresh.papersTitle', '论文与写作'],
                    'journals-links': ['refresh.journalsTitle', '期刊与出版'],
                    'entertainment-links': ['refresh.funTitle', '影音与娱乐'],
                    'tools-links': ['refresh.toolsTitle', '实用工具'],
                    'life-links': ['refresh.lifeTitle', '日常生活']
                };
                columns.forEach(column => {
                    const [key, title] = descriptions[column.id];
                    const heading = document.createElement('div');
                    heading.className = 'section-heading';
                    const h2 = document.createElement('h2');
                    h2.id = `${column.id}-heading`;
                    h2.dataset.i18n = key;
                    h2.textContent = translate(key, title);
                    column.setAttribute('aria-labelledby', h2.id);
                    const count = document.createElement('span');
                    count.className = 'section-count';
                    count.dataset.resourceCount = column.id === 'offen-links' ? column.querySelectorAll('[data-campus] .card').length : column.querySelectorAll('.card').length;
                    heading.append(h2, count);
                    column.prepend(heading);
                });
                const campus = document.querySelector('#offen-links .sub-column[data-campus]');
                campus.dataset.campus = 'true';
                const cards = Array.from(campus.querySelectorAll('.card'));
                const container = campus.querySelector('.card-container');
                container.classList.add('campus-directory');
                const groups = [
                    ['refresh.campusPublic', '校园入口', cards.slice(0, 5).concat(cards[11])],
                    ['refresh.campusInside', '校内系统', cards.slice(5, 11)],
                    ['refresh.campusOutside', '校外访问', cards.slice(12, 17)]
                ];
                groups.forEach(([key, label, items]) => {
                    const group = document.createElement('div');
                    group.className = 'campus-group';
                    const h4 = document.createElement('h4');
                    h4.dataset.i18n = key;
                    h4.textContent = translate(key, label);
                    const grid = document.createElement('div');
                    grid.className = 'card-container';
                    items.forEach(card => grid.appendChild(card));
                    group.append(h4, grid);
                    container.appendChild(group);
                });
                const note = document.createElement('p');
                note.className = 'section-note';
                note.dataset.i18n = 'refresh.campusNote';
                note.textContent = translate('refresh.campusNote', '校内系统需校园网络；校外访问请先登录学校 VPN。');
                campus.querySelector('h3').after(note);
                const recNote = document.createElement('p');
                recNote.className = 'section-note';
                recNote.dataset.i18n = 'refresh.recommendNote';
                recNote.textContent = translate('refresh.recommendNote', '常用网站会根据你的访问记录自动整理，仅保存在当前浏览器。');
                document.getElementById('common-recommendations').before(recNote);
                updateDirectoryLabels();
            }

            function updateDirectoryLabels() {
                const isEn = typeof LangManager !== 'undefined' && LangManager.getLang() === 'en';
                document.querySelectorAll('[data-resource-count]').forEach(el => {
                    const isCampus = el.closest('#offen-links');
                    el.textContent = `${el.dataset.resourceCount} ${isCampus ? (isEn ? 'campus links' : '个校园入口') : (isEn ? 'links' : '个入口')}`;
                });
                const totalLinks = Array.from(document.querySelectorAll('[data-resource-count]'))
                    .reduce((sum, el) => sum + (Number(el.dataset.resourceCount) || 0), 0)
                    + document.querySelectorAll('a.card[data-common-pinned="true"]').length;
                const totalCategories = document.querySelectorAll('main .column').length;
                document.getElementById('directory-summary').textContent = isEn
                    ? `${totalCategories} categories · ${totalLinks} links`
                    : `${totalCategories} 个分类 · ${totalLinks} 个资源入口`;
            }

            function bindEvents() {
                // 小屏把快捷操作收进原有顶栏，给卡片和星标留出完整的触摸区域。
                const contact = document.getElementById('open-contact-modal');
                const shortcut = document.getElementById('create-desktop-shortcut');
                function positionQuickActions() {
                    if (compactLayout.matches) {
                        document.querySelector('.top-bar-actions').prepend(shortcut, contact);
                        document.querySelector('header.nav-main').append(scrollTopBtn);
                    } else {
                        content.before(shortcut, contact, scrollTopBtn);
                    }
                }
                if (compactLayout.matches) positionQuickActions();
                compactLayout.addEventListener('change', positionQuickActions);

                const handleCardVisit = e => {
                    if ((e.type === 'click' && e.button !== 0) || (e.type === 'auxclick' && e.button !== 1)) return;
                    const card = e.target.closest('a.card, a.favorite-link');
                    if (!card || !trackCardClick(card)) return;
                    window.setTimeout(renderCommonRecommendations, 0);
                };
                document.addEventListener('click', handleCardVisit, { capture: true });
                document.addEventListener('auxclick', handleCardVisit, { capture: true });
                commonRecommendationToggle?.addEventListener('click', () => {
                    showAllCommonRecommendations = !showAllCommonRecommendations;
                    renderCommonRecommendations();
                });
                window.addEventListener('storage', e => {
                    if (e.key === CLICK_COUNT_KEY) renderCommonRecommendations();
                });

                toggleButton?.addEventListener('click', () => {
                    sidebar?.classList.toggle('hidden');
                    content?.classList.toggle('shifted');
                    document.body.classList.toggle('sidebar-collapsed', sidebar?.classList.contains('hidden'));
                    updateSidebarToggle();
                });

                themeCycleButtons.forEach(button => {
                    button.addEventListener('click', cycleTheme);
                });

                settingsButtons.forEach(button => {
                    button.addEventListener('click', openSettingsModal);
                });

                aboutButtons.forEach(button => {
                    button.addEventListener('click', openAboutModal);
                });

                themeOptionButtons.forEach(button => {
                    button.type = 'button';
                    button.addEventListener('click', () => {
                        applyTheme(button.dataset.themeOption || 'auto');
                    });
                });

                paletteOptionButtons.forEach(button => {
                    button.type = 'button';
                    button.addEventListener('click', () => {
                        applyPalette(button.dataset.paletteOption || 'rose');
                    });
                });

                backgroundOptionButtons.forEach(button => {
                    button.type = 'button';
                    button.addEventListener('click', () => {
                        const option = button.dataset.bgOption || 'peak';
                        if (option === 'custom') {
                            const input = document.getElementById('custom-bg-input');
                            if (input) input.click();
                        } else {
                            applyBackground(option);
                        }
                    });
                });

                const rotateModeSelect = document.getElementById('bg-rotate-mode');
                if (rotateModeSelect) {
                    rotateModeSelect.addEventListener('change', function() {
                        setBgRotateMode(this.value);
                        if (this.value !== 'fixed') {
                            advanceBgByMode();
                        }
                    });
                }

                navLinks.forEach(link => {
                    link.addEventListener('click', event => {
                        event.preventDefault();
                        setActiveColumn(link.dataset.target);
                    });
                });

                searchTabs.forEach(tab => {
                    tab.type = 'button';
                    tab.setAttribute('aria-pressed', String(tab.classList.contains('active')));
                    tab.addEventListener('click', () => {
                        searchTabs.forEach(item => {
                            item.classList.remove('active');
                            item.setAttribute('aria-pressed', 'false');
                        });

                        tab.classList.add('active');
                        tab.setAttribute('aria-pressed', 'true');
                        activeEngine = tab.dataset.engine || activeEngine;
                        if (searchInput && tab.dataset.placeholder) {
                            searchInput.placeholder = tab.dataset.placeholder;
                        }
                        searchInput?.focus();
                    });
                });

                let compositionFrame;
                searchInput?.addEventListener('compositionend', () => {
                    compositionFrame = requestAnimationFrame(() => filterCards());
                });
                searchInput?.addEventListener('input', event => {
                    if (event.isComposing) return;
                    cancelAnimationFrame(compositionFrame);
                    filterCards();
                });
                searchInput?.addEventListener('keydown', event => {
                    if (event.isComposing || event.keyCode === 229) return;
                    if (event.key === 'ArrowDown' && suggestionItems.length) {
                        event.preventDefault();
                        setActiveSuggestion(activeSuggestionIndex + 1);
                        return;
                    }
                    if (event.key === 'ArrowUp' && suggestionItems.length) {
                        event.preventDefault();
                        setActiveSuggestion(activeSuggestionIndex < 0 ? suggestionItems.length - 1 : activeSuggestionIndex - 1);
                        return;
                    }
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        if (suggestionItems[activeSuggestionIndex]) {
                            suggestionItems[activeSuggestionIndex].click();
                            return;
                        }
                        performExternalSearch();
                    }
                    if (event.key === 'Escape') {
                        if (searchSuggestions && !searchSuggestions.hidden) {
                            closeSuggestions();
                            return;
                        }
                        searchInput.value = '';
                        filterCards();
                    }
                });

                document.addEventListener('click', event => {
                    if (!searchSuggestions.hidden && !searchSuggestions.contains(event.target) && event.target !== searchInput) {
                        closeSuggestions();
                    }
                });

                searchButton?.addEventListener('click', performExternalSearch);
                clearSearchFilterButton?.addEventListener('click', () => {
                    if (searchInput) searchInput.value = '';
                    clearSearchFilter();
                    searchInput?.focus();
                });

                feedbackForm?.addEventListener('submit', event => {
                    event.preventDefault();
                    sendFeedback();
                });

                function saveScrollPosition() {
                    try { sessionStorage.setItem('zz-nav-scroll', window.scrollY); } catch {}
                }
                window.addEventListener('resize', requestActiveSectionUpdate);
                window.addEventListener('scroll', () => {
                    requestActiveSectionUpdate();
                    window.clearTimeout(scrollSaveTimer);
                    scrollSaveTimer = window.setTimeout(saveScrollPosition, 180);
                }, { passive: true });
                window.addEventListener('pagehide', saveScrollPosition);
                window.addEventListener('click', event => {
                    if (event.target === aboutModal) {
                        closeAboutModal();
                    }
                    if (event.target === announcement) {
                        closeAnnouncement(true);
                    }
                    if (event.target === contactModal) {
                        closeContactModal();
                    }
                    if (event.target === shortcutModal) {
                        closeDesktopShortcutModal();
                    }
                    if (event.target === settingsModal) {
                        closeSettingsModal();
                    }
                    if (event.target === gamesModal) {
                        closeGamesModal();
                    }
                });
                window.addEventListener('keydown', event => {
                    if (event.key === '/' && !hasOpenModal() && !event.ctrlKey && !event.metaKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { event.preventDefault(); searchInput?.focus(); }
                    if (event.key === 'Tab' && hasOpenModal()) {
                        const modal = document.querySelector('.modal.show');
                        const items = Array.from(modal.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')).filter(el => !el.disabled && el.getClientRects().length);
                        const first = items[0], last = items[items.length - 1];
                        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
                        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
                    }
                    if (event.key !== 'Escape') return;
                    if (aboutModal?.classList.contains('show')) {
                        closeAboutModal();
                    }
                    if (announcement?.classList.contains('show')) {
                        closeAnnouncement(true);
                    }
                    if (contactModal?.classList.contains('show')) {
                        closeContactModal();
                    }
                    if (shortcutModal?.classList.contains('show')) {
                        closeDesktopShortcutModal();
                    }
                    if (settingsModal?.classList.contains('show')) {
                        closeSettingsModal();
                    }
                    if (gamesModal?.classList.contains('show')) {
                        closeGamesModal();
                    }
                });
            }

            function init() {
                if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
                var savedScroll = null;
                try { savedScroll = sessionStorage.getItem('zz-nav-scroll'); } catch {}
                initDisplayPreferences();
                initEmailService();
                enhanceCards();
                setupDirectory();
                for (const column of columns) {
                    for (const group of getSubColumns(column)) {
                        groupCards.set(group, Array.from(group.querySelectorAll('a.card')));
                    }
                }
                setupModuleTabs();
                setupCampusTabs();
                document.addEventListener('DOMContentLoaded', () => {
                    if (!window.PersonalNav) renderCommonRecommendations();
                }, { once: true });
                searchHistoryItems = loadSearchHistory();
                renderSearchHistory();
                const customBgInput = document.getElementById('custom-bg-input');
                if (customBgInput) {
                    customBgInput.addEventListener('change', function() {
                        handleCustomBackground(this.files[0]);
                        this.value = '';
                    });
                }
                bindEvents();
                setActiveColumn(activeColumn()?.id || 'offen-links', false);
                updateSidebarToggle();
                updateActiveSectionFromScroll();
                updateCountdown();
                window.setInterval(updateCountdown, 60000);
                initCountdownSettings();

                if (savedScroll) {
                    window.setTimeout(function () {
                        window.scrollTo({ top: parseInt(savedScroll, 10), behavior: 'instant' });
                    }, 100);
                }



                document.body.classList.add('initialized');
            }

            window.closeAnnouncement = closeAnnouncement;
            window.openAboutModal = openAboutModal;
            window.closeAboutModal = closeAboutModal;
            window.openContactModal = openContactModal;
            window.closeContactModal = closeContactModal;
            window.closeSettingsModal = closeSettingsModal;
            window.openGamesModal = openGamesModal;
            window.closeGamesModal = closeGamesModal;
            window.showFeedbackModal = openContactModal;
            window.sendFeedback = sendFeedback;
            window.scrollToTop = scrollToTop;
            window.createDesktopShortcut = createDesktopShortcut;
            window.downloadDesktopShortcut = downloadDesktopShortcut;
            window.closeDesktopShortcutModal = closeDesktopShortcutModal;

            window.DirectoryTools = {
                openSettings: openSettingsModal,
                sources: directoryByUrl,
                refreshRecommendations: renderCommonRecommendations,
                setCustomBackground,
                applyBackground
            };
            try {
                init();
            } catch (e) {
                console.warn('Init error:', e);
                document.body.classList.add('initialized');
            }

            /* 语言切换时更新动态元素 */
            window.addEventListener('langchange', function() {
                searchRecords = new WeakMap();
                updateSidebarToggle();
                initTheme();
                applyPalette(activePaletteChoice, false);
                applyBackground(activeBackgroundChoice, false);
                updateCountdown();
                renderSearchHistory();
                // 动态副本不参与卡片翻译，只在语言切换时重建。
                commonRecommendationContainer.querySelectorAll('[data-frequent-clone]').forEach(card => {
                    iconObserver.unobserve(card.querySelector('img'));
                    (card.closest('.card-entry') || card).remove();
                });
                document.querySelectorAll('.card').forEach(card => {
                    const label = getCardLabel(card);
                    card.setAttribute('aria-label', card.dataset.tooltip ? `${label}：${card.dataset.tooltip}` : label);
                    card.title = card.dataset.tooltip || label;
                    const img = card.querySelector('img');
                    if (img?.src.startsWith('data:image/svg+xml')) img.src = createFallbackIcon(label);
                });
                // 重新生成模块标签页（标签文字已通过 data-i18n 翻译）
                columns.forEach(function(column) {
                    var existingTabs = column.querySelector(':scope > .module-tabs');
                    if (existingTabs) existingTabs.remove();
                });
                setupModuleTabs();
                updateDirectoryLabels();
                renderCommonRecommendations();
            });
        })();
