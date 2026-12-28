// Mini focení: the Czech weekday of a "19. 12." date in the current year (nominative), and the
// form after "na" ("na sobotu"), shared by the offer and the contact form
const miniWeekday = date => {
  const [d, m] = date.split('.').map(n => parseInt(n, 10));
  return ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'][new Date(new Date().getFullYear(), m - 1, d).getDay()];
};
const MINI_ACC = { 'neděle': 'neděli', 'středa': 'středu', 'sobota': 'sobotu' };

(() => {
  const page = location.pathname.split('/').pop() || 'index.html';
  const galleryPages = ['galerie-rodinna-fotografie.html', 'galerie-detsky-portret.html', 'galerie-video-pribeh.html', 'tehotenske-foceni-brno.html', 'newborn-foceni-brno.html'];
  const activePage = galleryPages.includes(page) ? 'portfolio.html' : page;
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href.includes('#')) return;
    // the parent "Galerie" lights up on any service page; the service itself in its submenu
    if (href === activePage || (a.closest('.nav-sub') && href === page)) a.classList.add('active');
  });
})();

// ---------- Mobile nav hamburger menu ----------
document.querySelectorAll('.nav-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const links = btn.closest('.nav').querySelector('.nav-links');
    const isOpen = links.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen);
    document.body.classList.toggle('nav-open', isOpen);
  });
});
document.querySelectorAll('.nav-links a').forEach(a => {
  a.addEventListener('click', () => {
    a.closest('.nav-links').classList.remove('open');
    a.closest('.nav').querySelector('.nav-toggle')?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  });
});

document.querySelectorAll('[data-row]').forEach(row => {
    const toggleRow = () => {
      const isOpen = row.classList.contains('open');
      document.querySelectorAll('[data-row]').forEach(r => {
        r.classList.remove('open');
        r.querySelector('.plus').textContent = '+';
        r.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        row.classList.add('open');
        row.querySelector('.plus').textContent = '×';
        row.setAttribute('aria-expanded', 'true');
      }
    };
    row.addEventListener('click', toggleRow);
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleRow(); }
    });
  });

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { threshold: 0, rootMargin: '0px 0px -5% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

  // ---------- Mobile hero slideshow — prev/next hint arrows ----------
  document.querySelectorAll('.hc-mobile-slideshow').forEach(wrap => {
    const track = wrap.querySelector('.hc-mobile-slides');
    const prev = wrap.querySelector('.hc-mobile-nav-prev');
    const next = wrap.querySelector('.hc-mobile-nav-next');
    if (!prev || !next) return;
    const step = () => track.querySelector('.hc-mobile-slide').getBoundingClientRect().width;
    const update = () => {
      wrap.classList.toggle('at-start', track.scrollLeft < 10);
      wrap.classList.toggle('at-end', track.scrollLeft > track.scrollWidth - track.clientWidth - 10);
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    update();
  });

  // ---------- Video gallery lightbox ----------
  const lightbox = document.querySelector('.video-lightbox');
  if (lightbox) {
    const frame = lightbox.querySelector('.lb-frame');
    const openVideo = (id) => {
      frame.innerHTML = `<iframe src="https://player.vimeo.com/video/${id}?autoplay=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Video"></iframe>`;
      lightbox.classList.add('open');
    };
    const closeVideo = () => {
      lightbox.classList.remove('open');
      frame.innerHTML = '';
    };
    document.querySelectorAll('.vcard[data-vimeo-id]').forEach(card => {
      card.addEventListener('click', () => openVideo(card.dataset.vimeoId));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openVideo(card.dataset.vimeoId); }
      });
    });
    lightbox.querySelector('.lb-close').addEventListener('click', closeVideo);
    lightbox.addEventListener('click', e => { if (e.target === lightbox) closeVideo(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeVideo(); });
  }

  // ---------- Like buttons on video cards ----------
  document.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      btn.classList.toggle('liked');
    });
  });

  // ---------- Mobile hero slides — only the slide currently in view plays; the other two
  // stay paused (not just muted) so the phone is never decoding 3 videos at once for a
  // row the user can only ever look at one panel of ----------
  document.querySelectorAll('[data-scroll-video-play] video').forEach(video => {
    let hasFinished = false;
    let retryQueued = false;
    video.addEventListener('ended', () => { hasFinished = true; });
    // on a slow mobile connection the video can still be buffering when it scrolls into
    // view, so play() silently rejects and it's stuck on the poster frame until the user
    // scrolls it out and back in — retrying once it's actually ready to play fixes that
    // without needing the user to re-trigger the intersection themselves.
    const tryPlay = () => {
      if (hasFinished) return;
      video.play().catch(() => {
        if (retryQueued) return;
        retryQueued = true;
        video.addEventListener('canplay', () => {
          retryQueued = false;
          if (!hasFinished) video.play().catch(() => {});
        }, { once: true });
      });
    };
    const slideObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) tryPlay();
        else video.pause();
      });
    }, { threshold: 0.6 });
    slideObserver.observe(video);
  });

  // ---------- Desktop hero video — plays through once, then just sits on its last frame
  // (no loop) instead of jumping back to the start or flashing black. Restarts from 0 the
  // next time it scrolls back into view (page load counts as the first entry, same as
  // [data-scroll-video-play] above) — but unlike that one, every re-entry replays it, not
  // just the first. ----------
  // The push-in onto the parents' kiss and the dissolve into the sharp photo
  // (images/hero/video-hero-end.jpg) are baked into the clip itself (frame-accurate, made
  // with ffmpeg) — the in-browser version (CSS transform + opacity crossfade, timed off
  // 'timeupdate') never lined up exactly and read as a glitch, per direct feedback. The
  // clip's last 1.6s already show that photo full-frame, so on 'ended' the panel only
  // swaps in the original JPG (.is-ended, style.css) for full sharpness after video
  // compression — same framing, so the swap itself is invisible. Cleared on replay.
  document.querySelectorAll('[data-replay-on-enter] video').forEach(video => {
    const panel = video.closest('[data-replay-on-enter]');
    video.addEventListener('ended', () => panel.classList.add('is-ended'));
    const replayObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        // autoplay already starts it on page load — don't rewind a clip that's playing,
        // only replay one that has finished or been paused by scrolling away
        if (entry.isIntersecting) { if (!video.paused && !video.ended) return; panel.classList.remove('is-ended'); video.currentTime = 0; video.play().catch(() => {}); }
        else video.pause();
      });
    }, { threshold: 0.6 });
    replayObserver.observe(video);
  });

  // ---------- Below-the-fold looping videos — no autoplay attribute (that made every page
  // download them up front); they start fetching and playing just before they scroll into view ----------
  const lazyVideos = document.querySelectorAll('video[data-lazy-autoplay]');
  if (lazyVideos.length) {
    const lazyObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        lazyObserver.unobserve(entry.target);
        entry.target.play().catch(() => {});
      });
    }, { rootMargin: '300px 0px' });
    lazyVideos.forEach(video => lazyObserver.observe(video));
  }

  // ---------- Banner videos — each stays grayscale until scrolled into view, then fades to color and plays ----------
  document.querySelectorAll('[data-scroll-video]').forEach(scrollVideo => {
    const scrollVideoEl = scrollVideo.querySelector('video');
    if (!scrollVideoEl) return;
    let scrollVideoStarted = false;
    const scrollVideoObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !scrollVideoStarted) {
          scrollVideoStarted = true;
          scrollVideo.classList.remove('video-bw');
          scrollVideoEl.play().catch(() => {});
        }
      });
    }, { threshold: 0.5 });
    scrollVideoObserver.observe(scrollVideo);
  });

  // ---------- QR discount banner (shown only when arriving via ?vizitka link on the business card) ----------
  (() => {
    const banner = document.querySelector('#qr-banner');
    if (!banner) return;
    if (!new URLSearchParams(location.search).has('vizitka')) return;
    banner.hidden = false;
    banner.querySelector('.qr-banner-close')?.addEventListener('click', () => { banner.hidden = true; });
  })();

  // ---------- Google Ads conversion measurement, with Consent Mode v2 in its basic form: until
  // someone clicks "Přijmout vše" every consent signal is denied and gtag.js is not even loaded,
  // so nothing about the visit reaches Google. Conversions: an enquiry form sent, a tap on the
  // phone number or the e-mail address. ----------
  const ADS = {
    id: 'AW-17631513167',
    form: 'AW-17631513167/eou8CPmh4sAdEM-UrtdB',
    contact: 'AW-17631513167/uS5OCPyh4sAdEM-UrtdB',
  };
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
  let adsLoaded = false;
  const loadAds = () => {
    if (adsLoaded) return;
    adsLoaded = true;
    gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ADS.id}`;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', ADS.id);
  };
  const trackConversion = sendTo => { if (adsLoaded) gtag('event', 'conversion', { send_to: sendTo }); };
  // global, because the contact-form handler further down lives in its own scope
  window.trackAdsConversion = kind => trackConversion(ADS[kind]);
  document.addEventListener('click', e => {
    if (e.target.closest('a[href^="tel:"], a[href^="mailto:"]')) trackConversion(ADS.contact);
  });
  // the ad click's id (gclid…) only reaches Google once cookies are accepted — often a page or
  // two later, when it's no longer in the address. Until then it rides along in the address of
  // internal links (nothing is stored on the device), so the enquiry is still credited to the ad
  (() => {
    const params = new URLSearchParams(location.search);
    const ids = ['gclid', 'gbraid', 'wbraid'].filter(k => params.has(k));
    if (!ids.length) return;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || adsLoaded) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      ids.forEach(k => { if (!url.searchParams.has(k)) url.searchParams.set(k, params.get(k)); });
      a.href = url.href;
    }, true);
  })();

  // ---------- Cookie consent bar ----------
  // v2 since Google Ads joined Vimeo (27 Nov 2026): an earlier "accepted" did not cover ads,
  // so everyone is asked once more
  (() => {
    const KEY = 'cookie-consent-v2';
    const bar = document.querySelector('.cookie-bar');
    if (localStorage.getItem(KEY) === 'accepted') loadAds();
    if (!bar) return;
    if (!localStorage.getItem(KEY)) bar.hidden = false;
    bar.querySelector('.cookie-accept')?.addEventListener('click', () => {
      localStorage.setItem(KEY, 'accepted');
      bar.hidden = true;
      loadAds();
    });
    bar.querySelector('.cookie-reject')?.addEventListener('click', () => {
      localStorage.setItem(KEY, 'rejected');
      bar.hidden = true;
    });
  })();

  // ---------- Contact form: prefill from the link that brought you here — a ceník package
  // (?sluzba=…&balicek=…) or the business-card discount (?vizitka) — so nobody has to
  // repeat what they already clicked on ----------
  (() => {
    const form = document.querySelector('[data-contact-form]');
    if (!form) return;
    const params = new URLSearchParams(location.search);
    const sluzba = params.get('sluzba');
    const select = form.querySelector('[name="sluzba"]');
    if (sluzba && select && [...select.options].some(o => o.value === sluzba)) select.value = sluzba;
    const balicek = params.get('balicek');
    const lines = [];
    if (balicek) lines.push(`Mám zájem o balíček ${balicek}.`);
    if (params.has('vizitka')) lines.push('Mám slevu 10 % z vizitky.');
    // from the mini-focení offer (switched off 17. 12. 2026, old links no longer prefill it): the chosen time goes into Kdy; mini sessions are only in the studio
    if (false && params.has('mini')) {
      if (select) select.value = 'Vánoční mini focení';
      const termin = form.querySelector('[name="termin"]');
      const den = params.get('den');
      const cas = params.get('cas');
      const wd = den ? miniWeekday(den) : '';
      const kdy = den ? `${wd} ${den}${cas ? ` v ${cas}` : ''}` : '';
      if (termin && kdy) termin.add(new Option(kdy, kdy.replace(`${wd} `, ''), true, true), 1);
      const misto = form.querySelector('[name="misto"]');
      if (misto) misto.value = 'v ateliéru';
      lines.push(kdy ? `Chtěli bychom si rezervovat vánoční mini focení na ${kdy.replace(wd, MINI_ACC[wd] || wd)}.` : 'Chtěli bychom si rezervovat vánoční mini focení.');
    }
    const zprava = form.querySelector('[name="zprava"]');
    if (lines.length && zprava && !zprava.value) zprava.value = lines.join(' ') + ' ';
  })();

  // ---------- Contact form: "Ještě nevím, potřebuji poradit" turns the form into a plain
  // question — Kdy/Kde hide (and are cleared, so nothing stale gets sent) and the message
  // field invites the question instead, so someone who only wants advice isn't faced with
  // what reads like a booking ----------
  (() => {
    const form = document.querySelector('[data-contact-form]');
    const select = form?.querySelector('[name="sluzba"]');
    if (!select) return;
    const ADVICE = 'Ještě nevím, potřebuji poradit';
    const planFields = ['termin', 'misto'].map(n => form.querySelector(`[name="${n}"]`)).filter(Boolean);
    const zprava = form.querySelector('[name="zprava"]');
    const zpravaLabel = zprava && form.querySelector(`label[for="${zprava.id}"]`);
    const defaults = zprava && { label: zpravaLabel?.innerHTML, placeholder: zprava.placeholder };
    const sync = () => {
      const advice = select.value === ADVICE;
      planFields.forEach(f => {
        f.closest('.cf-field').hidden = advice;
        if (advice) f.selectedIndex = 0;
      });
      if (!zprava) return;
      if (zpravaLabel) zpravaLabel.innerHTML = advice ? 'S&nbsp;čím vám můžu poradit?' : defaults.label;
      zprava.placeholder = advice ? 'Napište, co vás zajímá, a já poradím' : defaults.placeholder;
    };
    select.addEventListener('change', sync);
    form.addEventListener('reset', () => setTimeout(sync));
    sync();
  })();

  // ---------- Gift voucher order: the postal address is only asked for when the voucher
  // goes by post (and is cleared for PDF, so no stale address gets sent) ----------
  (() => {
    const form = document.querySelector('.voucher-order');
    const delivery = form?.querySelector('[name="doruceni"]');
    const address = form?.querySelector('[data-voucher-address]');
    if (!delivery || !address) return;
    const sync = () => {
      const pdf = delivery.value === 'PDF e-mailem';
      address.hidden = pdf;
      if (pdf) address.querySelector('textarea').value = '';
    };
    delivery.addEventListener('change', sync);
    form.addEventListener('reset', () => setTimeout(sync));
    sync();
  })();

  // ---------- Album order sheet: the radio rows + "add kartičky" checkbox write the same
  // sluzba strings the old dropdown sent, and the button carries the total ----------
  (() => {
    const form = document.querySelector('.album-order');
    if (!form) return;
    const LABELS = {
      velke: ['Album PDF – velké 30×30 (249 Kč)', 'Album PDF – velké 30×30 + kartičky (329 Kč)'],
      male: ['Album PDF – malé 22×22 (199 Kč)', 'Album PDF – malé 22×22 + kartičky (279 Kč)'],
      karticky: ['Kartičky PDF (129 Kč)'],
    };
    const addon = form.querySelector('.ao-addon');
    const addonBox = addon.querySelector('input');
    const hidden = form.querySelector('[name="sluzba"]');
    const btn = form.querySelector('.cf-submit');
    const sync = () => {
      const picked = form.querySelector('[name="produkt"]:checked');
      const isAlbum = picked.value !== 'karticky';
      addon.hidden = !isAlbum;
      const withCards = isAlbum && addonBox.checked;
      hidden.value = LABELS[picked.value][withCards ? 1 : 0];
      if (!btn.disabled) btn.textContent = `Objednat za ${+picked.dataset.price + (withCards ? 80 : 0)} Kč`;
    };
    form.addEventListener('change', sync);
    form.addEventListener('reset', () => setTimeout(sync));
    sync();
  })();

  // ---------- Contact form (sends via Web3Forms, no backend needed) ----------
  const WEB3FORMS_ACCESS_KEY = '678c6592-26f3-4337-82fc-1c2fd2dc5074';
  document.querySelectorAll('.contact-form').forEach(form => {
    const submitBtn = form.querySelector('.cf-submit');
    let status = form.querySelector('.cf-status');
    if (!status) {
      status = document.createElement('p');
      status.className = 'cf-status';
      submitBtn.insertAdjacentElement('afterend', status);
    }
    // gentle per-field hints instead of one red sentence for the whole form — each
    // missing field gets its own soft note right under it, and it disappears as soon
    // as you start typing there
    const hintFor = f => {
      if (f.name === 'jmeno') return 'Napište mi prosím, jak vám mám říkat.';
      if (f.name === 'email') return f.value.trim() ? 'Tenhle e-mail vypadá neúplně, mrkněte na něj prosím.' : 'Na jaký e-mail vám mám odpovědět?';
      if (f.name === 'telefon') return f.value.trim() ? 'Tohle číslo vypadá neúplně, mrkněte na něj prosím.' : 'Na jaké číslo vám můžu zavolat?';
      return 'Doplňte prosím.';
    };
    const clearHint = f => {
      f.classList.remove('cf-invalid');
      f.removeAttribute('aria-invalid');
      const h = f.nextElementSibling;
      if (h && h.classList.contains('cf-hint')) h.remove();
    };
    const showHint = f => {
      clearHint(f);
      f.classList.add('cf-invalid');
      f.setAttribute('aria-invalid', 'true');
      const h = document.createElement('p');
      h.className = 'cf-hint';
      h.textContent = hintFor(f);
      if (f.id) { h.id = `${f.id}-hint`; f.setAttribute('aria-describedby', h.id); }
      f.insertAdjacentElement('afterend', h);
    };
    form.querySelectorAll('input, textarea').forEach(field => {
      field.addEventListener('input', () => clearHint(field));
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();

      const invalidFields = Array.from(form.querySelectorAll('input, textarea')).filter(f => !f.checkValidity());
      form.querySelectorAll('.cf-invalid').forEach(clearHint);
      if (invalidFields.length) {
        invalidFields.forEach(showHint);
        status.textContent = '';
        status.removeAttribute('data-state');
        invalidFields[0].focus();
        return;
      }

      const name = form.querySelector('[name="jmeno"]').value.trim();
      const email = form.querySelector('[name="email"]').value.trim();
      const telefon = form.querySelector('[name="telefon"]')?.value.trim();
      const message = form.querySelector('[name="zprava"]').value.trim();
      const sluzba = form.querySelector('[name="sluzba"]')?.value;
      const termin = form.querySelector('[name="termin"]')?.value;
      const misto = form.querySelector('[name="misto"]')?.value;

      const idleLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Odesílám…';
      status.removeAttribute('data-state');
      status.textContent = '';

      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            subject: `${form.dataset.subject || 'Zpráva z webu'} od ${name}`,
            jmeno: name,
            email,
            ...(telefon ? { telefon } : {}),
            'o co má zájem': sluzba || '',
            'kdy chce fotit': termin || '',
            'kde chce fotit': misto || '',
            zprava: message,
            // extra fields a page adds itself (e.g. the gift voucher's delivery + address)
            ...Object.fromEntries([...form.querySelectorAll('[data-send]')].map(f => [f.dataset.send, f.value.trim()])),
            ...(form.querySelector('[name="souhlas"]') ? { 'souhlas s dodáním PDF (bez práva na odstoupení)': form.querySelector('[name="souhlas"]').checked ? 'ano' : 'ne' } : {}),
          }),
        });
        const data = await res.json();
        if (data.success) {
          window.trackAdsConversion?.('form');
          form.reset();
          submitBtn.textContent = 'Odesláno ✓';
          submitBtn.setAttribute('data-state', 'success');
          status.textContent = 'Děkuji, zpráva byla odeslána. Ozvu se vám do 24 hodin.';
          setTimeout(() => {
            submitBtn.textContent = idleLabel;
            submitBtn.removeAttribute('data-state');
            submitBtn.disabled = false;
            form.dispatchEvent(new Event('change'));
          }, 4000);
        } else {
          throw new Error(data.message || 'Odeslání se nezdařilo');
        }
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = idleLabel;
        status.textContent = 'Něco se nepovedlo. Napište mi prosím přímo na innaguba@seznam.cz.';
        status.setAttribute('data-state', 'error');
      }
    });
  });

  // ---------- Custom cursor — a circle that trails the pointer with a little lag, grows over
  // links/buttons. Only on devices with a real mouse (hover:hover + pointer:fine), never on touch. ----------
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const cursorDot = document.createElement('div');
    cursorDot.className = 'cursor-dot';
    document.body.appendChild(cursorDot);
    const cursorPoint = document.createElement('div');
    cursorPoint.className = 'cursor-point';
    document.body.appendChild(cursorPoint);
    document.body.classList.add('has-custom-cursor');

    let mouseX = 0, mouseY = 0, curX = 0, curY = 0, started = false;
    window.addEventListener('mousemove', e => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursorPoint.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      if (!started) {
        curX = mouseX;
        curY = mouseY;
        started = true;
        cursorDot.classList.add('is-visible');
        cursorPoint.classList.add('is-visible');
      }
    });
    document.addEventListener('mouseleave', () => {
      cursorDot.classList.remove('is-visible');
      cursorPoint.classList.remove('is-visible');
    });
    document.addEventListener('mouseenter', () => {
      cursorDot.classList.add('is-visible');
      cursorPoint.classList.add('is-visible');
    });

    const HOVER_TARGETS = 'a, button, .cf-radio, input, textarea, [role="button"], [data-row]';
    document.addEventListener('mouseover', e => {
      if (e.target.closest(HOVER_TARGETS)) cursorDot.classList.add('is-active');
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest(HOVER_TARGETS)) cursorDot.classList.remove('is-active');
    });

    const renderCursor = () => {
      curX += (mouseX - curX) * 0.7;
      curY += (mouseY - curY) * 0.7;
      cursorDot.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);
  }

  // ---------- Kontakt: smooth scroll — the main CTA glides down to the form instead of
  // jumping, so it's clear the form is further down the page. Scoped to this one link
  // (not a global scroll-behavior:smooth) so the instant scrollTo calls elsewhere keep
  // working as before. ----------
  const writeLink = document.querySelector('.contact-info-cta');
  const writeTarget = document.getElementById('kontakt');
  if (writeLink && writeTarget) {
    writeLink.addEventListener('click', e => {
      e.preventDefault();
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
      const top = writeTarget.getBoundingClientRect().top + window.scrollY - header - 40;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#kontakt');
    });
  }

  // ---------- Re-snap to a #kontakt link target after everything (images, widgets) has
  // finished loading — late-loading content above the form can otherwise push it down and
  // undo the browser's initial anchor jump. ----------
  if (location.hash === '#kontakt') {
    const snapToTarget = () => {
      const target = document.getElementById('kontakt');
      if (!target) return;
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
      const top = target.getBoundingClientRect().top + window.scrollY - header - 24;
      window.scrollTo(0, top);
    };
    window.addEventListener('load', snapToTarget);
    setTimeout(snapToTarget, 600);
  }

  // ---------- Ceník: align "V každém balíčku..." with the photo in the card above it (desktop
  // only) — measured directly against the real rendered photo position rather than mirrored via
  // CSS, since subtle flex differences made a pure-CSS mirror drift out of sync. ----------
  const cenikIncludedBody = document.querySelector('.cenik-included-body');
  if (cenikIncludedBody) {
    const alignCenikIncluded = () => {
      if (window.innerWidth < 901) {
        cenikIncludedBody.style.marginLeft = '';
        return;
      }
      const photos = document.querySelectorAll('.pb-featured .pb-photo');
      const referencePhoto = photos[photos.length - 1];
      const wrap = cenikIncludedBody.closest('.wrap');
      if (!referencePhoto || !wrap) return;
      const offset = referencePhoto.getBoundingClientRect().left - wrap.getBoundingClientRect().left;
      cenikIncludedBody.style.marginLeft = `${Math.max(offset, 0)}px`;
    };
    alignCenikIncluded();
    window.addEventListener('load', alignCenikIncluded);
    window.addEventListener('resize', alignCenikIncluded);
  }

  // ---------- O mně: widen the "Svatba tety" polaroid photo (desktop only) so its right edge
  // lines up with the "Proč právě já" photo further up the page — measured directly, same
  // reasoning as the Ceník alignment above. ----------
  const storyPhotoWide = document.querySelector('.story-photo-wide');
  if (storyPhotoWide) {
    const alignStoryPhotoWide = () => {
      if (window.innerWidth < 901) {
        storyPhotoWide.style.flex = '';
        storyPhotoWide.style.width = '';
        return;
      }
      const referencePhoto = document.querySelector('.proc-ja-photo');
      const wrap = storyPhotoWide.closest('.wrap');
      if (!referencePhoto || !wrap) return;
      const width = referencePhoto.getBoundingClientRect().right - wrap.getBoundingClientRect().left;
      storyPhotoWide.style.flex = 'none';
      storyPhotoWide.style.width = `${width}px`;
    };
    alignStoryPhotoWide();
    window.addEventListener('load', alignStoryPhotoWide);
    window.addEventListener('resize', alignStoryPhotoWide);
  }

  // ---------- Homepage: align the "Nemusí..." paragraph block to start where the left photo
  // of the proof-block section above ends (its right edge), so the page keeps one consistent
  // left-edge instead of following whatever's directly above it. ----------
  const reassureNarrow = document.querySelector('.reassure-narrow');
  if (reassureNarrow) {
    const alignReassureNarrow = () => {
      if (window.innerWidth < 901) {
        reassureNarrow.style.marginLeft = '';
        return;
      }
      const referencePhoto = document.querySelector('.proof-photo-col .proof-photo');
      const wrap = reassureNarrow.closest('.wrap');
      if (!referencePhoto || !wrap) return;
      const offset = referencePhoto.getBoundingClientRect().right - wrap.getBoundingClientRect().left;
      reassureNarrow.style.marginLeft = `${Math.max(offset, 0)}px`;
    };
    alignReassureNarrow();
    window.addEventListener('load', alignReassureNarrow);
    window.addEventListener('resize', alignReassureNarrow);
  }

  // ---------- Reference cards (testimonials): mobile shows them as a sticky card-stack where
  // each card must be at least as tall as the one before it to fully cover it while scrolling.
  // Martina's shorter quote left her card ~1 line short of Hanka's, so Hanka's card peeked out
  // from under it — equalize every card to the tallest one's natural height to guarantee coverage. ----------
  // On a screen too short to show a whole card under the header (small phones), the next
  // card would cover the quote before it's read — there the stack turns into a plain list.
  const refCards = document.querySelectorAll('.rg .card');
  if (refCards.length) {
    const refGrid = refCards[0].closest('.rg');
    const equalizeRefCards = () => {
      refCards.forEach(c => { c.style.minHeight = ''; });
      refGrid.classList.remove('rg-flat');
      if (window.innerWidth > 900) return;
      const max = Math.max(...[...refCards].map(c => c.getBoundingClientRect().height));
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
      const stickTop = parseFloat(getComputedStyle(refCards[0]).top) || header;
      const content = max - (parseFloat(getComputedStyle(refCards[0]).paddingBottom) || 0);
      if (stickTop + content > window.innerHeight) {
        refGrid.classList.add('rg-flat');
        return;
      }
      refCards.forEach(c => { c.style.minHeight = `${max}px`; });
    };
    equalizeRefCards();
    window.addEventListener('load', equalizeRefCards);
    window.addEventListener('resize', equalizeRefCards);
  }

  // ---------- Homepage: align the "Příběh, když se z malého světa..." line under the
  // proof-block photos to start at the same left edge as the "Děti rostou..." hero-lead
  // paragraph above it. ----------
  const proofQuote = document.querySelector('.proof-quote');
  if (proofQuote) {
    const alignProofQuote = () => {
      if (window.innerWidth < 901) {
        proofQuote.style.marginLeft = '';
        return;
      }
      const heroLead = document.querySelector('.hero-lead');
      const wrap = proofQuote.closest('.wrap');
      if (!heroLead || !wrap) return;
      const offset = heroLead.getBoundingClientRect().left - wrap.getBoundingClientRect().left;
      proofQuote.style.marginLeft = `${Math.max(offset, 0)}px`;
    };
    alignProofQuote();
    window.addEventListener('load', alignProofQuote);
    window.addEventListener('resize', alignProofQuote);
  }

  // ---------- Homepage hero kicker ("Rodinné focení a video v Brně a okolí") — one line
  // whenever it can fit: measures the real text width (it differs between browsers' font
  // rendering, so a CSS estimate wasn't reliable) and tightens the tracking from the
  // 0.24em design value just enough to fit, down to 0.06em. Below that it lets the line
  // wrap at its planned break between the two halves (.hc-kicker-part, style.css). ----------
  const heroKicker = document.querySelector('.hc-split-content .hc-kicker');
  if (heroKicker) {
    const kickerText = heroKicker.firstElementChild;
    const kickerCol = heroKicker.closest('.hc-split-content');
    const fitHeroKicker = () => {
      heroKicker.style.letterSpacing = '';
      kickerText.style.whiteSpace = '';
      if (window.innerWidth < 901) return;
      const colStyle = getComputedStyle(kickerCol);
      const colRight = kickerCol.getBoundingClientRect().right - parseFloat(colStyle.paddingRight);
      kickerText.style.whiteSpace = 'nowrap';
      for (let em = 0.24; em >= 0.06 - 1e-6; em -= 0.01) {
        heroKicker.style.letterSpacing = `${em.toFixed(2)}em`;
        if (kickerText.getBoundingClientRect().right <= colRight - 1) return;
      }
      heroKicker.style.letterSpacing = '';
      kickerText.style.whiteSpace = '';
    };
    fitHeroKicker();
    window.addEventListener('load', fitHeroKicker);
    window.addEventListener('resize', fitHeroKicker);
    document.fonts?.ready.then(fitHeroKicker);
  }

  // ---------- Homepage: footer reveal — the stage before the footer is position:sticky
  // (css/home-theme.css, .footer-reveal-stage) and pins while the footer slides up over it.
  // Its top offset has to depend on its own height: if it fits under the header it pins
  // right there, if it's taller it pins only once its bottom edge is in view (negative top).
  // The Google reviews widget inside loads late and changes height, hence ResizeObserver. ----------
  const revealStage = document.querySelector('.footer-reveal-stage');
  if (revealStage) {
    const syncRevealTop = () => {
      const headerH = document.querySelector('header')?.getBoundingClientRect().height || 72;
      const top = Math.min(headerH, window.innerHeight - revealStage.getBoundingClientRect().height);
      revealStage.style.setProperty('--reveal-top', `${top}px`);
    };
    syncRevealTop();
    window.addEventListener('resize', syncRevealTop);
    if ('ResizeObserver' in window) new ResizeObserver(syncRevealTop).observe(revealStage);

    // "Rack focus" transition (css/home-theme.css): progress = how far the footer's top edge
    // has travelled from the viewport bottom up to the header. --fr-dim recedes/blurs/fades
    // the stage across the whole slide; --fr-develop sharpens the quote, starting a little
    // later and finishing before the footer arrives, so it settles while still in motion.
    const revealFooter = document.querySelector('.footer-reveal');
    const desktopMotion = window.matchMedia('(min-width:901px) and (prefers-reduced-motion: no-preference)');
    if (revealFooter) {
      const clamp01 = (v) => Math.min(1, Math.max(0, v));
      let ticking = false;
      const syncDarkroom = () => {
        ticking = false;
        if (!desktopMotion.matches) return;
        const headerH = document.querySelector('header')?.getBoundingClientRect().height || 72;
        const travel = window.innerHeight - headerH;
        const p = clamp01((window.innerHeight - revealFooter.getBoundingClientRect().top) / travel);
        // dim/blur only starts once the footer has covered ~40% of the way up — starting
        // at once blurred the reviews while they were still being read (per direct feedback)
        revealStage.style.setProperty('--fr-dim', clamp01((p - 0.4) / 0.6).toFixed(3));
        revealFooter.style.setProperty('--fr-develop', clamp01((p - 0.15) / 0.6).toFixed(3));
      };
      const requestDarkroom = () => { if (!ticking) { ticking = true; requestAnimationFrame(syncDarkroom); } };
      syncDarkroom();
      window.addEventListener('scroll', requestDarkroom, { passive: true });
      window.addEventListener('resize', requestDarkroom);
      // late-loading content (reviews widget, lazy images above) shifts the footer without
      // any scroll event — re-sync on layout changes too, or the stage can stick mid-fade
      if ('ResizeObserver' in window) new ResizeObserver(requestDarkroom).observe(document.body);
    }
  }

  // ---------- Homepage: scroll-drift ("parallax") — shared helper for any image/video whose
  // CSS already expects it (130%-tall, centered via top:50% + translateY(-50% + var(--parallax-y)),
  // its container position:relative + overflow:hidden). This just computes, per matching element,
  // how far its container has scrolled through the viewport (0 = container's top just entering
  // from the bottom, 1 = its bottom just exiting at the top) and writes that as --parallax-y —
  // a CUSTOM PROPERTY, not the `transform` itself, specifically so it can coexist with a separate
  // :hover rule (on the same element, for the cards that have one) that writes --hover-scale;
  // the CSS rule combines both into one transform, instead of the two fighting to own it outright.
  // Skipped entirely under prefers-reduced-motion, matching [data-reveal]'s own handling. ----------
  const initScrollDrift = (selector) => {
    const els = [...document.querySelectorAll(selector)];
    if (!els.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      els.forEach(el => {
        const rect = el.parentElement.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
        const range = rect.height * 0.15; // half of the 30% extra height, in each direction
        el.style.setProperty('--parallax-y', `${(progress - 0.5) * range * 2}px`);
      });
      ticking = false;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  };
  // "Nejen fotografie... Vzpomínky" photo, the two proof-block then/now photos, the 3
  // "Jak můžeme zachytit vaše nejbližší?" cards (same selector also matches portfolio.html's
  // own 3 category cards — same .pg .pcard .thumb img markup), the 2 full-bleed video
  // banners, the video gallery's thumbnails, and the "O mně" story photos.
  // .proof-photo img used to be in this list too — dropped per direct instruction, the
  // 130%-tall overscan the effect needs was cropping into the photo itself.
  initScrollDrift('.memory-photo img');
  initScrollDrift('.pg .pcard .thumb img');
  initScrollDrift('.video-embed video');
  initScrollDrift('.reassure-video img');
  initScrollDrift('.ab-hero-photo img');
  initScrollDrift('.story-photo-drift img');
  initScrollDrift('.vcard .thumb img');
  initScrollDrift('.story-photo-polaroid img, .story-photo-polaroid video');
  initScrollDrift('.contact-info-photo img');

  // ---------- Photo gallery masonry (.pgg) — same idea as initScrollDrift above, but each
  // photo keeps its own native aspect ratio (CSS multi-column masonry) instead of a
  // fixed-ratio crop box, so there's no 130%-tall image to shift inside an overflow-hidden
  // frame without cropping it to a different shape than composed. Drifts the whole .pgg grid
  // (one photo series) as a single rigid unit instead of each item independently — items
  // drifting on their own computed each from its own height, so same-row neighbors (different
  // photo heights) drifted by very slightly different amounts, reading as the gaps between
  // photos randomly changing rather than a floating effect. Moving the whole grid together
  // means the spacing between photos never changes, only the series as a whole. ----------
  const initScrollFloat = (selector, maxRange) => {
    const els = [...document.querySelectorAll(selector)];
    if (!els.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      els.forEach(el => {
        const rect = el.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
        el.style.setProperty('--float-y', `${(progress - 0.5) * maxRange * 2}px`);
      });
      ticking = false;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  };
  // whole series floats as one unit — each stacked .pgg block drifting on its own made the
  // gap between blocks (e.g. a portrait row above a landscape row) shrink to almost nothing
  initScrollFloat('.pgg-series, :not(.pgg-series) > .pgg', 14);

  // ---------- Mouse parallax — tiles/photos tagged [data-parallax-depth] inside
  // gridSelector shift toward the cursor, closer ones (higher depth) moving further
  // than farther ones, instead of the whole group sliding as one flat sheet. Desktop-
  // with-a-mouse only (mousemove doesn't mean anything on touch), and skipped under
  // prefers-reduced-motion. Originally built for the homepage hero bento grid, where
  // scroll-tied movement doesn't work (hero is pinned via position:sticky for the
  // whole "curtain reveal" — see home-theme.css — so its own on-screen position barely
  // changes while visible) but mouse-tied movement does, since hero sticks around on
  // screen for a while, giving a cursor-driven effect time to be noticed. ----------
  const initMouseParallax = (gridSelector, maxShift) => {
    const grid = document.querySelector(gridSelector);
    const tiles = [...document.querySelectorAll(`${gridSelector} [data-parallax-depth]`)];
    if (!grid || !tiles.length || !window.matchMedia('(hover:hover) and (pointer:fine)').matches
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    grid.addEventListener('mousemove', e => {
      const rect = grid.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      tiles.forEach(tile => {
        const depth = parseFloat(tile.dataset.parallaxDepth) || 1;
        tile.style.transform = `translate(${nx * maxShift * depth}px, ${ny * maxShift * depth}px)`;
      });
    });
    grid.addEventListener('mouseleave', () => {
      tiles.forEach(tile => { tile.style.transform = ''; });
    });
  };
  // O mně: the two stacked intro photos — same layered "floating" feel the homepage
  // hero bento grid used to have, so the back photo peeking out behind the front one
  // reads as its own depth layer rather than one flat composition.
  initMouseParallax('.about-intro-photo-stack', 10);
  // O mně: "Proč právě já" photo — used to use scroll-drift like the other story photos,
  // but this photo's face sits close enough to the frame edge that panning it on scroll
  // cropped the face out at some scroll positions. Mouse parallax instead (css/style.css
  // oversizes the img only under the same hover+pointer-fine media query this needs).
  initMouseParallax('.why-photo', 5);

  // ---------- Footer "Nahoru": scroll back to the top without leaving a "#" in the URL.
  // On long pages (the galleries run to ~17 000px) it first jumps instantly to within one
  // screen of the top and only animates that last stretch — a smooth scroll across the
  // whole page is slow and easily interrupted. Instant jump under prefers-reduced-motion. ----------
  document.querySelectorAll('.to-top').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollTo(0, 0);
        return;
      }
      const nearTop = window.innerHeight * 1.5;
      if (window.scrollY > nearTop) window.scrollTo(0, nearTop);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

// ---------- "Jak focení probíhá": lights up the step currently being read
// and dims the rest (style.css, .js-process-focus), so attention moves one step at a
// time as you scroll — the derfleratelier.cz process-section idea. Skipped under
// prefers-reduced-motion: all steps then just stay fully visible. ----------
(() => {
  const steps = [...document.querySelectorAll('.process-step')];
  if (!steps.length) return;
  // the static thread line through the numerals (style.css, .process-steps::before): its
  // ends sit on the first and last numeral's centre
  const list = steps[0].parentElement;
  const numMid = step => { const n = step.querySelector('.process-num').getBoundingClientRect(); return n.top + n.height / 2 - list.getBoundingClientRect().top; };
  const placeThread = () => {
    list.style.setProperty('--steps-top', `${numMid(steps[0])}px`);
    list.style.setProperty('--steps-bottom', `${list.offsetHeight - numMid(steps[steps.length - 1])}px`);
  };
  placeThread();
  window.addEventListener('resize', placeThread);
  window.addEventListener('load', placeThread);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js-process-focus');
  let ticking = false;
  const update = () => {
    ticking = false;
    // the last step whose top has crossed 60 % of the screen height (the first step
    // before any has) — "nearest the middle" never reached the last step, since the
    // section ends before it can scroll that far up
    const line = window.innerHeight * 0.6;
    let best = steps[0];
    steps.forEach(step => { if (step.getBoundingClientRect().top < line) best = step; });
    steps.forEach(step => step.classList.toggle('is-active', step === best));
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

// ---------- O mně, "Proč právě se mnou?" (mobile): each reason lights up as it scrolls into
// the lower third of the screen and stays lit — see .why-reasons.is-lighting in style.css ----------
(() => {
  const reasons = document.querySelector('.why-reasons');
  if (!reasons || !('IntersectionObserver' in window)) return;
  if (!window.matchMedia('(max-width:900px) and (prefers-reduced-motion: no-preference)').matches) return;
  reasons.classList.add('is-lighting');
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      entry.target.classList.add('is-lit');
    });
  }, { rootMargin: '0px 0px -35% 0px' });
  reasons.querySelectorAll('.why-me-card').forEach(card => io.observe(card));
})();

// Photo placeholders: mark each .ph box loaded once its photo (or video poster) arrives;
// .ph-wait is added when the box scrolls into view, so the CSS spinner only shows for
// photos that are actually on screen and still loading.
(() => {
  const boxes = document.querySelectorAll('.ph');
  if (!boxes.length) return;
  const done = box => box.classList.add('ph-loaded');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('ph-wait');
    io.unobserve(e.target);
  }));
  boxes.forEach(box => {
    const video = box.querySelector('video[poster]');
    const img = box.querySelector('img');
    if (video) {
      const probe = new Image();
      probe.onload = probe.onerror = () => done(box);
      probe.src = video.getAttribute('poster');
    } else if (img) {
      if (img.complete && img.naturalWidth) return done(box);
      img.addEventListener('load', () => done(box), { once: true });
      img.addEventListener('error', () => done(box), { once: true });
    } else return done(box);
    io.observe(box);
  });
})();

// ---------- Mini focení 6., 13. and 19. 12.: never opens on its own (a full-screen offer on arrival hurts
// visitors and Google alike). A small card in the corner appears once the cookie choice is made and
// the visitor has scrolled a bit; the card, the homepage strip or a shared ?mini link open the offer. Everything about the offer lives in MINI —
// each day lists its own times; mark a slot as taken by adding it to that day's `taken`; each day drops out on its morning and
// the whole offer disappears after the last one ----------
(() => {
  const MINI = {
    days: [
      { date: '6. 12.', until: '2026-12-06T09:00:00+01:00', slots: ['10:40', '13:10'], taken: ['10:40', '13:10'] },
      { date: '13. 12.', until: '2026-12-13T09:00:00+01:00', slots: ['10:40', '11:30', '13:15', '14:15'], taken: ['10:40', '11:30', '13:15', '14:15'] },
      { date: '19. 12.', until: '2026-12-19T09:00:00+01:00', slots: ['11:30', '12:20', '13:15'], taken: ['11:30'] },
    ],
    photos: [
      ['mini-rodina-strom', 'Rodiče se dvěma dcerkami v bordových šatech u vánočního stromečku'],
      ['mini-tehotenske', 'Těhotná maminka v bílém svetru sedí na pohovce a drží si bříško'],
      ['mini-miminko', 'Miminko v červeném sedí na stoličce u stromečku a drží vánoční tamburínu'],
      ['mini-ultrazvuk', 'Nastávající rodiče se opírají čely a drží snímek z ultrazvuku'],
    ],
  };
  // switched off 17. 12. 2026 at her request (no more mini sessions on the web); set to false to bring it back
  const OFF = true;
  const days = MINI.days.filter(d => Date.now() < Date.parse(d.until));
  if (OFF || !days.length) return;
  // the weekday comes from the date itself (19. 12. is a Saturday): "Neděle 6. a 13. 12." when all
  // the days left share one, "6., 13. a 19. 12." when they don't, or just the one day that is left
  const weekday = d => miniWeekday(d.date);
  const nums = days.map(d => d.date.split(' ')[0]);
  const list = nums.length > 1 ? `${nums.slice(0, -1).join(', ')} a ${nums[nums.length - 1]} 12.` : days[0].date;
  const sameDay = days.every(d => weekday(d) === weekday(days[0]));
  const when = sameDay ? `${weekday(days[0])[0].toUpperCase()}${weekday(days[0]).slice(1)} ${list}` : list;
  if (/kontakt|darkovy-poukaz|obchodni-podminky|ochrana-osobnich-udaju|\/en(\.html)?$/.test(location.pathname)) return;
  // Google Ads landing pages stay about what the ad promised
  if (/newborn-foceni-brno|tehotenske-foceni-brno|galerie-rodinna-fotografie|galerie-detsky-portret|galerie-video-pribeh|album-k-vytisteni/.test(location.pathname)) return;
  if (!window.HTMLDialogElement) return;

  const store = (s, k, v) => { try { return v === undefined ? s.getItem(k) : s.setItem(k, v); } catch (e) { return null; } };

  // a fully booked day stays in the list, crossed out like a taken time; the first one with a free slot starts selected
  const openDays = days.filter(d => d.slots.some(s => !d.taken.includes(s)));
  const slotChips = day => day.slots.map(s => {
    const off = day.taken.includes(s);
    return `<label><input type="radio" name="mini-cas" value="${s}"${off ? ' disabled' : ''}><span${off ? ' aria-label="' + s + ', obsazeno"' : ''}>${s}</span></label>`;
  }).join('');
  const dayLabel = d => `${weekday(d)[0].toUpperCase()}${weekday(d).slice(1)} ${d.date}`;
  const dayChips = days.map(d => {
    const full = !openDays.includes(d);
    return `<label><input type="radio" name="mini-den" value="${d.date}"${full ? ' disabled' : d === openDays[0] ? ' checked' : ''}><span${full ? ` aria-label="${dayLabel(d)}, obsazeno"` : ''}>${dayLabel(d)}${full ? ' <small>obsazeno</small>' : ''}</span></label>`;
  }).join('');

  const dlg = document.createElement('dialog');
  dlg.className = 'mini-offer';
  dlg.setAttribute('aria-labelledby', 'mini-title');
  dlg.innerHTML = `
    <div class="mini-photos" aria-hidden="true"></div>
    <form class="mini-body" method="dialog" tabindex="-1" autofocus>
      <button class="mini-close" value="later" aria-label="Zavřít nabídku">×</button>
      <p class="mini-kicker">${when} v&nbsp;Brně</p>
      <h2 id="mini-title">Vánoční <em>mini</em> focení</h2>
      <p class="mini-lead">Krátké, přirozené a&nbsp;bez stresu. Rodinné fotky, které dáte babičkám pod stromeček nebo pošlete v&nbsp;přání, i&nbsp;když na velké focení teď není čas.</p>
      <dl class="mini-facts">
        <div><dt>Rozsah</dt><dd>25 minut focení</dd></div>
        <div><dt>V ceně</dt><dd>15 upravených fotografií</dd></div>
        <div><dt>Místo</dt><dd>v&nbsp;ateliéru u&nbsp;stromečku</dd></div>
        <div class="mini-price"><dt>Cena</dt><dd>2 900 <span>Kč</span></dd></div>
      </dl>
      ${openDays.length ? `
      ${days.length > 1 ? `<fieldset class="mini-pick"><legend>Který den?</legend><div class="mini-chips">${dayChips}</div></fieldset>` : ''}
      <fieldset class="mini-pick"><legend>Vyberte si čas</legend><div class="mini-chips mini-slots" style="--n:${openDays[0].slots.length}">${slotChips(openDays[0])}</div></fieldset>
      <div class="mini-actions">
        <a class="about-cta-btn mini-go" href="/kontakt.html?mini=1&amp;den=${encodeURIComponent(openDays[0].date)}#kontakt">Rezervovat termín</a>
        <button class="mini-later" value="later">Teď ne</button>
      </div>`
      : `<p class="mini-note">Všechny termíny jsou už obsazené. Děkuji za zájem!</p>
      <div class="mini-actions"><button class="mini-later" value="later">Zavřít</button></div>`}
    </form>`;
  document.body.appendChild(dlg);

  // after closing: a small card in the corner — photo, date, name — that reopens the offer;
  // its own × hides it for the rest of the visit
  const tab = document.createElement('aside');
  tab.className = 'mini-tab';
  tab.setAttribute('aria-label', `Vánoční mini focení ${when}`);
  tab.hidden = true;
  tab.innerHTML = `
    <button type="button" class="mini-tab-open">
      <img src="/images/mini-foceni/${MINI.photos[0][0]}-600.webp?v=5" alt="" width="48" height="60">
      <span><b>Vánoční <em>mini</em> focení</b></span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </button>
    <button type="button" class="mini-tab-x" aria-label="Skrýt">×</button>`;
  document.body.appendChild(tab);
  const TAB_OFF = 'mini-tab-off';
  const showTab = () => { if (!store(sessionStorage, TAB_OFF)) tab.hidden = false; };
  tab.querySelector('.mini-tab-x').addEventListener('click', () => { tab.hidden = true; store(sessionStorage, TAB_OFF, '1'); });
  // stay above the cookie bar while it is up
  const bar = document.querySelector('.cookie-bar');
  const lift = () => tab.style.setProperty('--mini-lift', bar && !bar.hidden ? bar.offsetHeight + 'px' : '0px');
  if (bar) new MutationObserver(lift).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', lift);
  lift();

  // photos: the first one loads with the dialog, the rest only once it is open, then a slow crossfade
  const box = dlg.querySelector('.mini-photos');
  const imgs = MINI.photos.map(([f, alt], i) => {
    const img = document.createElement('img');
    img.alt = alt;
    img.sizes = '(max-width:760px) 100vw, 704px';
    img.dataset.srcset = `/images/mini-foceni/${f}-600.webp?v=5 600w, /images/mini-foceni/${f}-1000.webp?v=5 1000w, /images/mini-foceni/${f}-1400.webp?v=5 1400w`;
    if (i === 0) { img.srcset = img.dataset.srcset; img.className = 'is-on'; }
    box.appendChild(img);
    return img;
  });
  let timer = null, cur = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startShow = () => {
    imgs.forEach(img => { if (!img.srcset) img.srcset = img.dataset.srcset; });
    if (still || timer) return;
    timer = setInterval(() => {
      imgs[cur].classList.remove('is-on');
      cur = (cur + 1) % imgs.length;
      imgs[cur].classList.add('is-on');
    }, 4200);
  };

  // the site's custom cursor lives in <body>, which a modal dialog covers from the top layer,
  // so it moves into the dialog while it is open and back out afterwards
  const cursorEls = () => document.querySelectorAll('.cursor-dot, .cursor-point');
  const open = () => { dlg.showModal(); dlg.append(...cursorEls()); tab.hidden = true; startShow(); };
  // × and "Teď ne" are submit buttons of the method="dialog" form, so the browser closes it natively;
  // the listener is only a backup
  dlg.querySelector('.mini-close').addEventListener('click', e => { e.preventDefault(); dlg.close('later'); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close('later'); }); // click on the backdrop
  dlg.addEventListener('close', () => {
    clearInterval(timer); timer = null;
    document.body.append(...cursorEls());
    showTab();
  });
  tab.querySelector('.mini-tab-open').addEventListener('click', open);

  // homepage: the offer also sits in the page itself as a quiet strip
  const strip = document.querySelector('.mini-strip');
  if (strip) { const kicker = strip.querySelector('.mini-strip-kicker'); if (kicker) kicker.innerHTML = `${when} v&nbsp;Brně`; strip.hidden = false; strip.addEventListener('click', e => { e.preventDefault(); open(); }); }

  // the chosen time and place travel to the contact form in the link
  const go = dlg.querySelector('.mini-go');
  if (go) dlg.addEventListener('change', e => {
    // another day: its own taken slots, and the chosen time starts over
    if (e.target.name === 'mini-den') {
      const day = openDays.find(d => d.date === e.target.value);
      const box = dlg.querySelector('.mini-slots');
      box.innerHTML = slotChips(day);
      box.style.setProperty('--n', day.slots.length);
    }
    const q = new URLSearchParams({ mini: '1' });
    const den = dlg.querySelector('[name="mini-den"]:checked');
    if (den) q.set('den', den.value); else q.set('den', openDays[0].date);
    const cas = dlg.querySelector('[name="mini-cas"]:checked');
    if (cas) q.set('cas', cas.value);
    go.href = `/kontakt.html?${q}#kontakt`;
  });

  // a shared link (innaguba.com/?mini, or /mini-foceni/ which forwards there) always opens the offer
  if (new URLSearchParams(location.search).has('mini')) { setTimeout(open, 500); return; }
  // the corner card waits until the cookie bar is answered and the visitor has scrolled past
  // most of the first screen, so there is never more than one thing over the page
  let scrolled = false;
  const ready = () => { if (scrolled && store(localStorage, 'cookie-consent-v2')) showTab(); };
  const onScroll = () => { if (scrollY > innerHeight * 0.7) { scrolled = true; removeEventListener('scroll', onScroll); ready(); } };
  addEventListener('scroll', onScroll, { passive: true });
  if (bar) new MutationObserver(ready).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
})();
