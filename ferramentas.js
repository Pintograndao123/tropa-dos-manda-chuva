(function () {
  "use strict";

  var brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  /* ---------- Calculadora de meta de poupanca (planejamento pessoal) ---------- */
  var form = document.querySelector("[data-calc-form]");
  if (form) {
    var targetInput = form.querySelector("#calc-target");
    var savedInput = form.querySelector("#calc-saved");
    var monthsInput = form.querySelector("#calc-months");
    var errorNode = document.querySelector("[data-calc-error]");
    var resultBox = document.querySelector("[data-calc-result]");
    var resultValue = document.querySelector("[data-calc-value]");
    var resultNote = document.querySelector("[data-calc-note]");

    function setError(message) {
      if (errorNode) errorNode.textContent = message || "";
    }

    function parseNumber(input) {
      if (!input) return NaN;
      var raw = String(input.value).replace(/\s/g, "");
      if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw)) {
        raw = raw.replace(/\./g, "").replace(",", ".");
      } else {
        raw = raw.replace(",", ".");
      }
      return raw === "" ? NaN : Number(raw);
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      setError("");

      var target = parseNumber(targetInput);
      var saved = parseNumber(savedInput);
      var months = parseNumber(monthsInput);

      if (!isFinite(target) || target <= 0) {
        setError("Informe um valor alvo maior que zero.");
        if (targetInput) targetInput.focus();
        return;
      }
      if (!isFinite(saved) || saved < 0) {
        setError("Informe quanto voce ja guardou (pode ser zero).");
        if (savedInput) savedInput.focus();
        return;
      }
      if (!isFinite(months) || months < 1 || Math.floor(months) !== months) {
        setError("Informe o numero de meses (a partir de 1).");
        if (monthsInput) monthsInput.focus();
        return;
      }
      if (saved > target) {
        setError("Voce ja guardou mais do que a meta. Ajuste o valor alvo ou o que ja foi guardado.");
        return;
      }

      var remaining = target - saved;
      var perMonth = remaining / months;

      if (resultValue) resultValue.textContent = brl.format(perMonth);
      if (resultNote) {
        resultNote.textContent =
          "Faltam " +
          brl.format(remaining) +
          " para a meta de " +
          brl.format(target) +
          " em " +
          months +
          (months === 1 ? " mes" : " meses") +
          ", guardando " +
          brl.format(perMonth) +
          " por mes. Isso e apenas uma divisao simples do seu planejamento pessoal.";
      }
      if (resultBox) resultBox.hidden = false;
    });
  }

  /* ---------- Checklist interativo de entrevista ---------- */
  var checklist = document.querySelector("[data-checklist]");
  if (checklist) {
    var boxes = Array.prototype.slice.call(
      checklist.querySelectorAll('input[type="checkbox"]')
    );
    var bar = document.querySelector("[data-checklist-bar]");
    var count = document.querySelector("[data-checklist-count]");
    var resetBtn = document.querySelector("[data-checklist-reset]");
    var doneMsg = document.querySelector("[data-checklist-done]");
    var STORAGE_KEY = "tmc-interview-checklist";

    function saveState() {
      var state = boxes.map(function (box) {
        return box.checked ? 1 : 0;
      });
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        /* ignora: checklist funciona em memoria */
      }
    }

    function loadState() {
      try {
        var raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        var state = JSON.parse(raw);
        if (!Array.isArray(state)) return;
        boxes.forEach(function (box, i) {
          box.checked = state[i] === 1;
        });
      } catch (err) {
        /* ignora estado invalido */
      }
    }

    function update() {
      var done = boxes.filter(function (box) {
        return box.checked;
      }).length;
      var total = boxes.length || 1;
      var pct = Math.round((done / total) * 100);

      boxes.forEach(function (box) {
        var li = box.closest("li");
        if (li) li.classList.toggle("is-done", box.checked);
      });
      if (bar) bar.style.width = pct + "%";
      if (count) {
        count.textContent =
          done === 0
            ? "Nenhum item marcado ainda. Comece pelo primeiro passo."
            : done + " de " + total + " itens concluidos (" + pct + "%).";
      }
      if (doneMsg) {
        doneMsg.hidden = done !== total;
      }
      saveState();
    }

    loadState();
    boxes.forEach(function (box) {
      box.addEventListener("change", update);
    });
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        boxes.forEach(function (box) {
          box.checked = false;
        });
        update();
      });
    }
    update();
  }
})();
