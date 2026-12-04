/* =========================================================================
   Math Jewel Hunters — what makes this trainer itself.

   Loaded before app.js, which is shared with the other trainer and reads
   everything game-specific from here: the operator, the words on screen, the
   colours the effects throw around, and which pairs the forge will offer.

   The pool rules mirror engine.Operation on the server — they decide what the
   preview shows, so a hunt the preview accepts is one the server accepts too.
   ========================================================================= */
(() => {
  "use strict";

  const TIMES = "×";
  const FACTOR = "factor"; // the answer is the missing factor, not the product

  /**
   * The numbers one side draws from: the list it names, or the run it spans.
   * Mirrors engine.clean_side on the server — a side is a *set* of numbers, so
   * repeats fold together and the order they were typed in says nothing.
   */
  function side(values, list, lo, hi) {
    const given = Array.isArray(values[list])
      ? values[list]
      : run(values[lo], values[hi]);
    return [...new Set(given)].sort((a, b) => a - b);
  }

  function run(lo, hi) {
    const out = [];
    for (let n = lo; n <= hi; n++) out.push(n);
    return out;
  }

  const sides = (values) => [
    side(values, "lefts", "m1", "m2"),
    side(values, "rights", "s1", "s2"),
  ];

  /** Multiplication keeps every pair: none of them go anywhere awkward. */
  function count(values) {
    const [lefts, rights] = sides(values);
    return lefts.length * rights.length;
  }

  window.MathHunterGame = {
    id: "multiplication",
    glyph: TIMES,
    storage: "mjh", // localStorage namespace, kept apart from the other trainer's
    negativeOption: false, // nothing here goes below zero
    // Dividing is multiplying read backwards, so a hunt here can blank out a
    // factor instead of the product — see the missing-factor option in the forge.
    factorOption: true,
    sideModes: { m: "one", s: "range" }, // the forge opens on "3 × [1…10]"

    words: {
      sealed: "purified",
      mark: "🔮", // stands in for a picture pack with no thumbnail
      mastered: "⟡ SHARD PURIFIED ⟡",
      unsealed: "THE SHARD IS TAINTED!",
      timeUp: "⏳ TIME'S UP!",
      tryAgain: "TRY IT AGAIN",
      victoryCount: "shards purified",
      poolCount: (n) => `${n} shard${n === 1 ? "" : "s"} in this hunt`,
      praise: ["WIND SCAR! +1", "SACRED ARROW! +1", "IRON REAVER! +1", "CLEAN SLASH! +1", "SHARP! +1"],
      corrected: ["FIXED IT! +1", "THAT'S IT! +1", "GOT IT NOW! +1"],
      slow: ["GOT IT — now faster!", "Correct! Speed it up.", "Nice — quicker next time."],
    },

    palette: {
      embers: ["rgba(255,207,107,", "rgba(86,223,180,", "rgba(255,69,111,", "rgba(154,82,214,"],
      burst: ["#ffcf6b", "#56dfb4", "#ff456f", "#9a52d6", "#f7f2e2"],
      confetti: ["#ffcf6b", "#56dfb4", "#ff456f", "#9a52d6", "#f7f2e2", "#ff8a5c"],
      charm: "#fffaf0", // the paper charms in the confetti
      charmInk: "rgba(190,30,60,.9)",
      done: "#ffcf6b", // the progress ring on a hunt card
      going: "#56dfb4",
    },

    pool: {
      count,

      /** Every pair in the pool, in the order the hunt board shows them. */
      pairs(values) {
        const [lefts, rights] = sides(values);
        const pairs = [];
        for (const m of lefts) {
          for (const s of rights) pairs.push([m, s]);
        }
        return pairs;
      },

      /** What is wrong with these numbers, or null when nothing is. */
      validate(values, rules) {
        const max = rules.max_operand;
        // A side given as the two ends of a run has to read in that order.
        if (values.m1 !== undefined && values.m1 > values.m2) {
          return "The number of groups has to go from low to high.";
        }
        if (values.s1 !== undefined && values.s1 > values.s2) {
          return "The group sizes have to go from low to high.";
        }
        const [lefts, rights] = sides(values);
        if ([...lefts, ...rights].some((n) => !Number.isInteger(n) || n < 0 || n > max)) {
          return `Numbers must be between 0 and ${max}.`;
        }
        if (!lefts.length) return "Pick at least one number of groups.";
        if (!rights.length) return "Pick at least one group size.";
        // The answer pad holds three digits, so a hunt whose biggest product runs
        // past that would contain problems that cannot be answered at all.
        const m2 = Math.max(...lefts);
        const s2 = Math.max(...rights);
        const biggest = m2 * s2;
        if (biggest > max) {
          return `${m2} ${TIMES} ${s2} is ${biggest}, past the ${max} the answer pad holds — lower the numbers.`;
        }
        // Hunting the missing factor of 0 groups is hopeless: every answer fits,
        // and read as a division it is a division by zero.
        if (values.answer_mode === FACTOR && lefts.includes(0)) {
          return "0 groups has no missing factor to find — drop the 0, or answer the product instead.";
        }
        const total = count(values);
        if (total > rules.max_pool_size) {
          return `Those numbers make ${total} problems — keep it to ${rules.max_pool_size} or fewer.`;
        }
        return null;
      },
    },
  };
})();
