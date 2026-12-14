/*
  Page reveal animations (GSAP + ScrollTrigger + SplitText).
  Transform and opacity only. The ticker track is never touched.
  If GSAP fails to load, .js-anim is removed so everything stays visible.
*/
(() => {
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) {
    document.documentElement.classList.remove("js-anim");
    document.querySelectorAll(".scroller.is-pinned-scroll").forEach((el) => {
      el.classList.remove("is-pinned-scroll");
    });
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);

  ScrollTrigger.config({ ignoreMobileResize: true });

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: reduce)", () => {
    document.documentElement.classList.remove("js-anim");
    return () => {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        document.documentElement.classList.add("js-anim");
      }
    };
  });

  mm.add(
    {
      isMobile: "(max-width: 767.98px) and (prefers-reduced-motion: no-preference)",
      isDesktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
    },
    (context) => {
      const { isMobile } = context.conditions;
      /* Long travel + a long expo tail: quick to appear, slow to settle. */
      const yCard = isMobile ? 32 : 56;
      const yText = isMobile ? 24 : 36;
      const duration = isMobile ? 1 : 1.3;
      const lineDuration = isMobile ? 1 : 1.2;
      const ease = "expo.out";
      const view = {
        start: "top 88%",
        once: true,
        toggleActions: "play none none none",
      };
      const reveal = !("animFallback" in document.documentElement.dataset);
      const splits = [];
      const cleanups = [];

      const fadeUp = (targets, vars = {}) => {
        const nodes = gsap.utils.toArray(targets);
        if (!nodes.length) return;
        return gsap.from(nodes, {
          y: yText,
          opacity: 0,
          duration,
          ease,
          ...vars,
        });
      };

      const splitLines = (el, vars = {}) => {
        if (!el) return;
        const split = SplitText.create(el, {
          type: "lines",
          linesClass: "anim-line",
          mask: "lines",
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.lines, {
              yPercent: 100,
              stagger: 0.09,
              duration: lineDuration,
              ease,
              ...vars,
            });
          },
        });
        splits.push(split);
        return split;
      };

      /*
        Entrance reveals. Skipped if the <head> fallback already showed the page
        (GSAP arrived after 3s): replaying them would hide content that's on screen.
      */
      if (reveal) {
        /* 1–2. Section headings + the copy that sits under them */
        gsap.utils.toArray("h2.section-title").forEach((heading) => {
          splitLines(heading, {
            scrollTrigger: { trigger: heading, ...view },
          });
        });

        fadeUp(".coop-intro", {
          delay: 0.2,
          scrollTrigger: { trigger: "#wspolpraca-title", ...view },
        });

        fadeUp(".contact-lead", {
          delay: 0.2,
          scrollTrigger: { trigger: "#kontakt .contact-title", ...view },
        });

        /* 3. Hero — on load, not on scroll. Overlapping steps; everything has started by 0.5s. */
        const heroHeading = document.querySelector(".hero-copy h1");
        const heroBadge = document.querySelector(".hero-titles .badge");
        const heroLead = document.querySelector(".hero-lead");
        const heroCta = document.querySelector(".hero-copy .btn-xl");
        const heroImage = document.querySelector(".hero-doctor");
        const heroBits = [heroBadge, heroHeading, heroLead, heroCta, heroImage].filter(Boolean);
        gsap.set(heroBits, { opacity: 0 });
        document.documentElement.classList.add("is-anim-ready");

        if (heroHeading) {
          splits.push(
            SplitText.create(heroHeading, {
              type: "lines",
              linesClass: "anim-line",
              mask: "lines",
              autoSplit: true,
              onSplit(self) {
                gsap.set(heroHeading, { opacity: 1 });
                const tl = gsap.timeline({ defaults: { ease } });
                if (heroImage) {
                  tl.fromTo(
                    heroImage,
                    { opacity: 0, scale: 1.06 },
                    { opacity: 1, scale: 1, duration: 1.6, clearProps: "transform" },
                    0,
                  );
                }
                if (heroBadge) {
                  tl.fromTo(heroBadge, { y: yText, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0);
                }
                tl.from(self.lines, { yPercent: 100, duration: 1.2, stagger: 0.09 }, 0.08);
                if (heroLead) {
                  tl.fromTo(heroLead, { y: yText, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1 }, 0.32);
                }
                if (heroCta) {
                  tl.fromTo(
                    heroCta,
                    { y: yText, opacity: 0 },
                    {
                      y: 0,
                      opacity: 1,
                      duration: 1.1,
                      clearProps: "all",
                    },
                    0.46,
                  );
                }
                return tl;
              },
            }),
          );
        }

        /* 4. Co daje — tabs on desktop; scroller wrapper once on mobile */
        const tabs = gsap.utils.toArray(".benefits-tab");
        const benefitsDeck = document.querySelector(".benefits-cards");
        if (isMobile) {
          if (benefitsDeck) {
            gsap.from(benefitsDeck, {
              y: yText,
              opacity: 0,
              duration,
              ease,
              delay: 0.15,
              scrollTrigger: { trigger: benefitsDeck, ...view },
              clearProps: "transform",
            });
          }
        } else {
          if (tabs.length) {
            gsap.from(tabs, {
              x: -32,
              opacity: 0,
              stagger: 0.08,
              duration,
              ease,
              delay: 0.15,
              scrollTrigger: { trigger: ".benefits-tabs", ...view },
              clearProps: "transform",
            });
          }
          if (benefitsDeck) {
            gsap.from(benefitsDeck, {
              y: yText,
              opacity: 0,
              duration,
              ease,
              delay: 0.22,
              scrollTrigger: { trigger: benefitsDeck, ...view },
              clearProps: "transform",
            });
          }
        }

        /* 5. Pricing */
        gsap.utils.toArray(".pricing-group").forEach((group) => {
          const heading = group.querySelector(".pricing-heading");
          const table = group.querySelector(".pricing-table");
          const rows = group.querySelectorAll(".pricing-table tbody tr");
          const card = group.querySelector(".price-card");

          if (heading) {
            fadeUp(heading, { scrollTrigger: { trigger: heading, ...view } });
          }
          if (table) {
            gsap.from(table, {
              y: yText,
              opacity: 0,
              duration,
              ease,
              scrollTrigger: { trigger: table, ...view },
            });
          }
          if (rows.length) {
            gsap.from(rows, {
              y: isMobile ? 10 : 12,
              opacity: 0,
              duration: duration * 0.8,
              stagger: 0.04,
              ease,
              delay: 0.08,
              scrollTrigger: { trigger: table || group, ...view },
            });
          }
          if (card) {
            gsap.from(card, {
              y: yText,
              opacity: 0,
              scale: 0.96,
              duration,
              ease,
              scrollTrigger: { trigger: card, ...view },
              clearProps: "transform",
            });
          }
        });

        /* 6. Współpraca steps (≥768 grid only; ≤767 the pinned track below owns them) */
        const steps = gsap.utils.toArray(".step-card");
        if (!isMobile && steps.length) {
          gsap.from(steps, {
            y: yCard,
            opacity: 0,
            stagger: 0.1,
            duration,
            ease,
            delay: 0.12,
            scrollTrigger: { trigger: ".steps", ...view },
            clearProps: "transform",
          });
        }

        /* 7. Contact: copy + form, then the agent card. Buttons are not animated. */
        fadeUp(".form-card", {
          delay: 0.12,
          scrollTrigger: { trigger: ".form-card", ...view },
        });
        fadeUp(".agent-card", {
          delay: 0.22,
          scrollTrigger: { trigger: ".agent-card", ...view },
        });
      }

      /*
        ≤767: when the Współpraca section's bottom edge meets the screen bottom, the
        whole page frame above the contact section (.pin-viewport) holds in place and
        vertical scroll moves the cards 1 → 4. Then the page scrolls on.

        The hold is CSS position: sticky (components/scroller.css), so the browser's
        compositor does it and it cannot jitter or jump the way a scripted pin of a
        frame this tall does on phones. JS only supplies the distance and scrubs x.
        No scroll snapping: it drags the page after the finger lifts.
      */
      const spacer = document.querySelector("[data-pin-spacer]");
      const coop = document.querySelector("#wspolpraca");
      const clip = coop?.querySelector("[data-steps-pin]");
      const track = coop?.querySelector("[data-steps]");
      const cards = track ? [...track.children] : [];
      if (isMobile && spacer && clip && track && cards.length > 1) {
        /*
          Exact horizontal overflow. Not track.scrollWidth: with overflow visible it
          drops the trailing padding, so card 4 would overshoot the right gutter.
          Rect deltas inside the track are transform-invariant.
        */
        const lastCard = cards[cards.length - 1];
        const scrollDist = () =>
          Math.max(
            0,
            lastCard.getBoundingClientRect().right -
              track.getBoundingClientRect().left +
              parseFloat(getComputedStyle(track).paddingRight) -
              clip.clientWidth,
          );

        /* The spacer grows by the distance before ScrollTrigger measures anything. */
        const setDistance = () => spacer.style.setProperty("--pin-distance", `${scrollDist()}px`);
        spacer.classList.add("is-pinning");
        setDistance();
        ScrollTrigger.addEventListener("refreshInit", setDistance);

        const tween = gsap.to(track, {
          x: () => -scrollDist(),
          ease: "none",
          force3D: true,
          scrollTrigger: {
            id: "coop-pin",
            trigger: spacer,
            start: () => `bottom-=${scrollDist()} bottom`,
            end: "bottom bottom",
            scrub: 0.5,
            invalidateOnRefresh: true,
            refreshPriority: 1,
          },
        });

        /* Keyboard: tabbing to a card scrolls the page to that card's position. */
        const onCardFocus = (event) => {
          const st = tween.scrollTrigger;
          const i = cards.indexOf(event.target.closest(".step-card"));
          if (!st || i < 0) return;
          window.scrollTo({ top: st.start + (st.end - st.start) * (i / (cards.length - 1)) });
        };
        track.addEventListener("focusin", onCardFocus);
        cleanups.push(() => {
          track.removeEventListener("focusin", onCardFocus);
          ScrollTrigger.removeEventListener("refreshInit", setDistance);
          spacer.classList.remove("is-pinning");
          spacer.style.removeProperty("--pin-distance");
          gsap.set(track, { clearProps: "transform" });
        });
      }

      document.fonts.ready.then(() => ScrollTrigger.refresh());
      if (document.readyState === "complete") ScrollTrigger.refresh();
      else window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });

      return () => {
        cleanups.forEach((fn) => fn());
        splits.forEach((split) => split.revert());
      };
    },
  );
})();
