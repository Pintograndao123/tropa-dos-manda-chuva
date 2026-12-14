(function () {
  "use strict";

  var form = document.querySelector("[data-script-form]");
  if (!form) return;

  var topicInput = document.querySelector("#script-topic");
  var formatInput = document.querySelector("#script-format");
  var goalInput = document.querySelector("#script-goal");
  var toneInput = document.querySelector("#script-tone");
  var errorEl = document.querySelector("[data-script-error]");
  var outputEl = document.querySelector("[data-script-output]");
  var blocksEl = document.querySelector("[data-script-blocks]");
  var copyBtn = document.querySelector("[data-script-copy]");
  var downloadBtn = document.querySelector("[data-script-download]");
  var statusEl = document.querySelector("[data-copy-status]");
  var currentText = "";

  var CTA = {
    follow: "Segue a tropa pra mais conteúdo de corre, dinheiro e atitude.",
    comment: "Comenta aqui embaixo: sua resposta pode virar o próximo vídeo.",
    save: "Salva esse post pra não esquecer na hora do corre.",
    tag: "Marca a tropa que anda com você."
  };

  var HOOKS = {
    pov: [
      "POV: {t} e você lembra que é adulto.",
      "POV: {t} — e ninguém avisou que ia ser assim.",
      "POV: você tentando resolver {t} e o dia já acabou."
    ],
    list: [
      "3 coisas que ninguém te conta sobre {t}.",
      "3 sinais de que {t} está pedindo atenção.",
      "Três verdades sobre {t} que a tropa aprende no corre."
    ],
    thesis: [
      "Opinião impopular: {t} não é sorte. É método.",
      "Sobre {t}: o básico bem feito vence o discurso bonito.",
      "Se {t} ainda te trava, o problema pode não ser você."
    ],
    beforeafter: [
      "Antes: {t} dominava você. Depois: você domina.",
      "Antes de entender {t}: o corre te levava. Depois: você leva o corre.",
      "Se {t} te apertava, olha o que muda o jogo."
    ]
  };

  var MIDDLES = {
    pov: [
      "A real: ninguém nasce sabendo lidar com {t}. A tropa erra, aprende e ri depois.",
      "O detalhe que muda tudo: pare de terceirizar {t}. Comece pequeno, faça o básico e anote o que funciona.",
      "No começo é confusão. Depois vira rotina. O segredo é não desistir na primeira porta fechada."
    ],
    thesis: [
      "O erro é tratar {t} como sorte. Sorte é visita; método é morador.",
      "Quem se prepara fala com calma. Quem improvisa fala alto. Em {t}, preparo ganha.",
      "Faça o simples: entenda o problema, escreva uma resposta curta e treine em voz alta."
    ],
    beforeafter: [
      "O antes é confusão. O depois é rotina: um passo por vez, sem drama.",
      "Tropa boa não resolve sozinha, mas também não deixa ninguém no meio do corre.",
      "Um passo por dia resolve mais do que uma explosão de segunda-feira."
    ]
  };

  var LIST_BANK = [
    [
      "Pesquise o básico: o que trava de verdade em {t}?",
      "Anote o que entra e o que sai. No papel, sem desculpa.",
      "Não troque o certo pelo “vou pensar”."
    ],
    [
      "Chame alguém de confiança e compare a visão.",
      "Faça uma coisa por dia que resolva {t}.",
      "Revise no fim da semana: funcionou? Repita."
    ],
    [
      "Olhe o problema de perto antes de opinar.",
      "Conte um caso real, com número e resultado.",
      "Devolva uma pergunta boa no final."
    ]
  ];

  var TONE_PREFIX = {
    humor: "",
    direto: "",
    motivacional: "Sem enrolação: "
  };

  var FORMAT_LABEL = {
    pov: "POV",
    list: "Lista de 3",
    thesis: "Tese / opinião",
    beforeafter: "Antes e depois"
  };

  function deaccent(value) {
    return String(value)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function hashString(value) {
    var h = 0;
    for (var i = 0; i < value.length; i += 1) {
      h = (h * 31 + value.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function pick(list, seed, salt) {
    if (!list || !list.length) return "";
    return list[(seed + salt) % list.length];
  }

  function fill(template, topic) {
    return String(template).replace(/\{t\}/g, topic);
  }

  function hashtagsFor(topic, format) {
    var words = deaccent(topic)
      .replace(/[^a-zA-Z0-9 ]/g, " ")
      .split(/\s+/)
      .filter(function (word) {
        return word.length > 1;
      })
      .slice(0, 3);
    var tags = ["#TropaDosMandaChuva"];
    if (words.length) {
      tags.push(
        "#" +
          words
            .map(function (word) {
              return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            })
            .join("")
      );
    }
    var formatTag = {
      pov: "#Pov",
      list: "#Lista",
      thesis: "#Opiniao",
      beforeafter: "#AntesEDepois"
    };
    if (formatTag[format]) tags.push(formatTag[format]);
    tags.push("#Corre");
    return tags.slice(0, 5);
  }

  function buildScript(topic, format, goal, tone) {
    var safeFormat = HOOKS[format] ? format : "pov";
    var safeGoal = CTA[goal] ? goal : "follow";
    var safeTone = Object.prototype.hasOwnProperty.call(TONE_PREFIX, tone) ? tone : "humor";
    var seed = hashString(topic + "|" + safeFormat + "|" + safeGoal + "|" + safeTone);
    var hook = fill(pick(HOOKS[safeFormat], seed, 1), topic);
    var scene2;
    if (safeFormat === "list") {
      var items = LIST_BANK[(seed + 2) % LIST_BANK.length];
      scene2 = items
        .map(function (item, index) {
          return index + 1 + ". " + fill(item, topic);
        })
        .join("\n");
    } else {
      scene2 = fill(pick(MIDDLES[safeFormat], seed, 3), topic);
    }
    var cta = CTA[safeGoal];
    var scene3 = (TONE_PREFIX[safeTone] || "") + cta;
    var tags = hashtagsFor(topic, safeFormat);
    var caption = [hook, "", scene2, "", cta, "", tags.join(" ")].join("\n");
    return {
      topic: topic,
      formatLabel: FORMAT_LABEL[safeFormat],
      hook: hook,
      scene2: scene2,
      scene3: scene3,
      caption: caption,
      hashtags: tags.join(" "),
      blocks: [
        { title: "Gancho (0–2 s)", text: hook },
        { title: "Cena 2 (2–7 s)", text: scene2 },
        { title: "Cena 3 / CTA (7–10 s)", text: scene3 },
        { title: "Legenda", text: caption },
        { title: "Hashtags", text: tags.join(" ") }
      ]
    };
  }

  function render(script) {
    blocksEl.textContent = "";
    script.blocks.forEach(function (block) {
      var wrap = document.createElement("div");
      wrap.className = "script-block";
      var title = document.createElement("h3");
      title.textContent = block.title;
      var text = document.createElement("p");
      text.textContent = block.text;
      wrap.appendChild(title);
      wrap.appendChild(text);
      blocksEl.appendChild(wrap);
    });
    currentText = (
      "ROTEIRO — TROPA DOS MANDA CHUVA\n" +
      "Tema: " + script.topic + "\n" +
      "Formato: " + script.formatLabel + "\n\n" +
      script.blocks
        .map(function (block) {
          return "[" + block.title.toUpperCase() + "]\n" + block.text;
        })
        .join("\n\n") +
      "\n"
    );
    outputEl.hidden = false;
    statusEl.textContent = "";
    if (outputEl.scrollIntoView) {
      outputEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  var chips = document.querySelectorAll("[data-topic-chip]");
  Array.prototype.forEach.call(chips, function (chip) {
    chip.addEventListener("click", function () {
      topicInput.value = chip.getAttribute("data-topic-chip") || chip.textContent || "";
      topicInput.focus();
      errorEl.textContent = "";
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var topic = (topicInput.value || "").replace(/\s+/g, " ").trim();
    if (topic.length < 3) {
      errorEl.textContent = "Digite um tema com pelo menos 3 caracteres.";
      outputEl.hidden = true;
      topicInput.focus();
      return;
    }
    if (topic.length > 70) {
      errorEl.textContent = "Tema muito longo: use até 70 caracteres.";
      outputEl.hidden = true;
      topicInput.focus();
      return;
    }
    errorEl.textContent = "";
    var script = buildScript(
      topic,
      formatInput.value,
      goalInput.value,
      toneInput.value
    );
    render(script);
  });

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    statusEl.textContent = ok ? "Roteiro copiado." : "Não foi possível copiar. Selecione o texto manualmente.";
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      if (!currentText) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(currentText).then(
          function () {
            statusEl.textContent = "Roteiro copiado.";
          },
          function () {
            fallbackCopy(currentText);
          }
        );
      } else {
        fallbackCopy(currentText);
      }
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      if (!currentText) return;
      var blob = new Blob([currentText], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "roteiro-tropa.txt";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      statusEl.textContent = "Arquivo .txt gerado.";
    });
  }
})();
