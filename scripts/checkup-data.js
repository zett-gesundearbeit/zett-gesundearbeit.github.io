"use strict";

(() => {
  const equipmentAnswers = (descriptions) => [
    { id: "yes", label: descriptions.yesLabel || "Ja, problemlos", detail: descriptions.yes, rating: "good" },
    { id: "partly", label: descriptions.partlyLabel || "Teilweise", detail: descriptions.partly, rating: "improve" },
    { id: "no", label: descriptions.noLabel || "Nein", detail: descriptions.no, rating: "change" },
    { id: "unsure", label: "Kann ich gerade nicht beurteilen", detail: "Ich möchte die Situation erst noch prüfen.", rating: "unknown" }
  ];

  const frequencyAnswers = (descriptions) => [
    { id: "always", label: "Fast immer", detail: descriptions.always, rating: "good" },
    { id: "often", label: "Häufig", detail: descriptions.often, rating: "good" },
    { id: "sometimes", label: "Gelegentlich", detail: descriptions.sometimes, rating: "improve" },
    { id: "rarely", label: "Selten oder nie", detail: descriptions.rarely, rating: "change" },
    { id: "unsure", label: "Kann ich nicht beurteilen", detail: descriptions.unsure || "Ich kann mein typisches Verhalten gerade nicht einschätzen.", rating: "unknown" }
  ];

  const issueOptions = {
    f1FootContact: [
      { id: "still_missing", label: "Ja, auch nach passender Einstellung fehlt der Fußkontakt." },
      { id: "resolved", label: "Nein, nach der Einstellung stehen die Füße vollständig auf." },
      { id: "not_adjusted", label: "Sitz- und Arbeitshöhe habe ich noch nicht passend eingestellt." },
      { id: "unknown", label: "Ich kann es noch nicht beurteilen.", exclusive: true }
    ],
    f2ChairSetup: [
      { id: "yes", label: "Ja, ich weiß, wie ich Stuhl und Tisch passend einstellen kann." },
      { id: "no", label: "Nein, ich brauche dabei Unterstützung." },
      { id: "unknown", label: "Ich bin mir nicht sicher.", exclusive: true }
    ],
    f6Lighting: [
      { id: "too_dim", label: "Zu wenig Licht" },
      { id: "glare", label: "Direkte Blendung" },
      { id: "reflection", label: "Spiegelungen" },
      { id: "daylight", label: "Ungünstige Veränderungen im Tagesverlauf" },
      { id: "unknown", label: "Ursache unklar", exclusive: true }
    ],
    f7Mouse: [
      { id: "far", label: "Die Maus liegt zu weit entfernt." },
      { id: "shape", label: "Die Mausform ist unangenehm." },
      { id: "grip", label: "Ich muss die Maus fest greifen." },
      { id: "hand", label: "Die Handhaltung ist unangenehm." },
      { id: "precision", label: "Die Bedienung ist unpräzise." },
      { id: "unknown", label: "Ich kann es nicht genau beurteilen.", exclusive: true }
    ],
    f11Movement: [
      { id: "forget", label: "Ich vergesse es im Arbeitsalltag." },
      { id: "no_standing", label: "Mir fehlt eine geeignete Möglichkeit, im Stehen zu arbeiten." },
      { id: "tasks", label: "Meine Aufgaben lassen wenig Bewegung zu." },
      { id: "meetings", label: "Ich habe viele aufeinanderfolgende Termine." },
      { id: "physical", label: "Körperliche Einschränkungen erschweren mir den Wechsel." },
      { id: "other", label: "Andere Gründe." }
    ],
    f12Breaks: [
      { id: "forget", label: "Ich vergesse es während der Arbeit." },
      { id: "meetings", label: "Meine Termine lassen wenig Spielraum." },
      { id: "workload", label: "Ich habe zu viele Aufgaben oder zu wenig Zeit." },
      { id: "availability", label: "Meine Tätigkeit erfordert dauerhafte Erreichbarkeit." },
      { id: "options", label: "Mir fehlen geeignete Möglichkeiten." },
      { id: "other", label: "Andere Gründe." }
    ],
    f13Noise: [
      { id: "people", label: "Gespräche und Telefonate im Raum" },
      { id: "notifications", label: "Digitale Benachrichtigungen" },
      { id: "questions", label: "Spontane Rückfragen" },
      { id: "switching", label: "Häufig wechselnde Aufgaben" },
      { id: "retreat", label: "Fehlende Rückzugsmöglichkeiten" },
      { id: "other", label: "Andere Gründe." }
    ],
    f14Focus: [
      { id: "notifications", label: "Digitale Benachrichtigungen" },
      { id: "people", label: "Gespräche oder spontane Rückfragen" },
      { id: "switching", label: "Häufig wechselnde Aufgaben" },
      { id: "retreat", label: "Fehlende Rückzugsmöglichkeiten" },
      { id: "workload", label: "Viele parallele Aufgaben" },
      { id: "other", label: "Andere Gründe." }
    ],
    f15Workload: [
      { id: "meetings", label: "Zu viele aufeinanderfolgende Termine" },
      { id: "workload", label: "Hohe Arbeitsmenge oder knappe Fristen" },
      { id: "unplanned", label: "Ungeplante Aufgaben und Unterbrechungen" },
      { id: "other", label: "Andere Gründe." }
    ]
  };

  const followUps = {
    f1FootContact: {
      prompt: "Fehlt der vollständige Fußkontakt auch dann, wenn Sitz- und Arbeitshöhe passend eingestellt sind?",
      type: "single",
      options: issueOptions.f1FootContact,
      showFor: ["partly", "no"]
    },
    f2ChairSetup: {
      prompt: "Weißt du, wie du deinen Bürostuhl und Schreibtisch auf deine Bedürfnisse einstellen kannst?",
      type: "single",
      options: issueOptions.f2ChairSetup,
      showFor: ["partly", "no"]
    },
    f6Lighting: {
      prompt: "Was stört dich konkret? Du kannst mehrere Punkte auswählen.",
      type: "multiple",
      options: issueOptions.f6Lighting,
      showFor: ["partly", "no"]
    },
    f7Mouse: {
      prompt: "Was fällt dir bei der Mausbedienung schwer? Du kannst mehrere Punkte auswählen.",
      type: "multiple",
      options: issueOptions.f7Mouse,
      showFor: ["partly", "no"]
    },
    f11Movement: {
      prompt: "Was erschwert dir häufigere Positionswechsel? Du kannst mehrere Gründe auswählen.",
      type: "multiple",
      options: issueOptions.f11Movement,
      showFor: ["sometimes", "rarely"]
    },
    f12Breaks: {
      prompt: "Was erschwert dir regelmäßige Unterbrechungen? Du kannst mehrere Gründe auswählen.",
      type: "multiple",
      options: issueOptions.f12Breaks,
      showFor: ["sometimes", "rarely"]
    },
    f13Noise: {
      prompt: "Was unterbricht deine Konzentration hauptsächlich? Du kannst mehrere Punkte auswählen.",
      type: "multiple",
      options: issueOptions.f13Noise,
      showFor: ["sometimes", "rarely"]
    },
    f14Focus: {
      prompt: "Was erschwert dir die Konzentration hauptsächlich? Du kannst mehrere Punkte auswählen.",
      type: "multiple",
      options: issueOptions.f14Focus,
      showFor: ["sometimes", "rarely"]
    },
    f15Workload: {
      prompt: "Was macht Erholungsphasen und Bewegung im Arbeitsalltag schwierig? Du kannst mehrere Punkte auswählen.",
      type: "multiple",
      options: issueOptions.f15Workload,
      showFor: ["sometimes", "rarely"]
    }
  };

  const causeRecommendations = {
    f7: {
      far: {
        title: "Maus näher an die Tastatur legen",
        why: "Du hast angegeben, dass die Maus zu weit entfernt liegt.",
        self: "Lege die Maus unmittelbar neben die Tastatur und prüfe, ob dein Oberarm entspannt bleibt.",
        team: "Prüft, ob die Tastaturanordnung mehr Platz für die Maus lässt.",
        success: "Du erreichst die Maus ohne weites Greifen.",
        productIds: []
      },
      shape: {
        title: "Andere Mausform ausprobieren",
        why: "Du hast die Form der Maus als unangenehm beschrieben.",
        self: "Vergleiche bei einer typischen Aufgabe eine andere Mausform. Ein Trackball kann eine weitere Möglichkeit sein.",
        team: "Bitte um eine Gelegenheit, unterschiedliche Zeigegeräte auszuprobieren.",
        success: "Du kannst die Maus locker greifen und sicher bedienen.",
        productIds: ["mouseShape", "trackball"]
      },
      grip: {
        title: "Mausgröße und Griff vergleichen",
        why: "Du hast angegeben, dass du die Maus fest greifen musst.",
        self: "Prüfe, ob Größe und Form deiner Maus zu deiner Hand passen. Vergleiche bei Bedarf ein anderes Modell.",
        team: "Besprich, ob du eine andere Mausgröße ausprobieren kannst.",
        success: "Du bedienst die Maus mit lockerem Griff.",
        productIds: ["mouseShape"]
      },
      hand: {
        title: "Handhaltung bei der Mausbedienung verändern",
        why: "Du hast eine unangenehme Handhaltung bei der Mausbedienung ausgewählt.",
        self: "Lege die Maus näher heran und vergleiche bei Bedarf eine andere Form oder einen Trackball.",
        team: "Prüft, ob Anordnung oder Form des Zeigegeräts angepasst werden kann.",
        success: "Deine Hand bleibt bei typischen Aufgaben entspannt.",
        productIds: ["mouseShape", "trackball"]
      },
      precision: {
        title: "Mausbedienung und Zeigergeschwindigkeit prüfen",
        why: "Du hast angegeben, dass die Mausbedienung unpräzise ist.",
        self: "Prüfe die Zeigergeschwindigkeit und übe die Bedienung in einer typischen Anwendung.",
        team: "Bitte bei Bedarf um Unterstützung bei den Geräteeinstellungen.",
        success: "Du kannst den Zeiger bei üblichen Aufgaben kontrolliert bewegen.",
        productIds: []
      }
    },
    f11: {
      forget: {
        title: "Bewegungsanlässe in den Alltag einbauen",
        why: "Du hast angegeben, dass du Bewegung im Arbeitsalltag leicht vergisst.",
        self: "Verknüpfe Bewegung mit einem passenden Anlass. Stehe bei einem Telefonat auf, wenn du dafür keinen Bildschirm brauchst. Eine freiwillige Erinnerung kann dich unterstützen.",
        team: "Vereinbart im Team passende Bewegungsanlässe, ohne feste Vorgaben für alle.",
        success: "Du findest im Tagesablauf Gelegenheiten, deine Sitzposition zu verlassen.",
        productIds: []
      },
      no_standing: {
        title: "Möglichkeiten für passende Tätigkeiten finden",
        why: "Du hast angegeben, dass dir eine geeignete Möglichkeit zum Arbeiten im Stehen fehlt.",
        self: "Prüfe vorhandene Ausstattung und überlege, welche Aufgaben sich sicher im Stehen erledigen lassen.",
        team: "Besprich, ob passende Ausstattung erprobt werden kann. Stehen ist keine Voraussetzung; wähle eine für dich geeignete Bewegung.",
        success: "Du kennst eine sichere, für dich passende Möglichkeit, deine Position zu verändern.",
        productIds: []
      },
      tasks: {
        title: "Bewegung mit geeigneten Aufgaben verbinden",
        why: "Du hast angegeben, dass deine Aufgaben wenig Bewegung zulassen.",
        self: "Nutze einen kurzen Weg oder erledige eine geeignete Aufgabe im Stehen, wenn du dafür keinen Bildschirm brauchst.",
        team: "Prüft gemeinsam, ob einzelne Abläufe mehr Bewegungsspielraum zulassen.",
        success: "Du findest eine Möglichkeit, dich zu bewegen, ohne deine Aufgaben zu erschweren.",
        productIds: []
      },
      meetings: {
        title: "Abstände zwischen Terminen ermöglichen",
        why: "Du hast viele aufeinanderfolgende Termine als Hindernis genannt.",
        self: "Bitte um kurze Übergänge zwischen direkt aufeinanderfolgenden Besprechungen.",
        team: "Vereinbart kurze Zeitabstände zwischen aufeinanderfolgenden Videobesprechungen.",
        success: "Zwischen Terminen bleibt Zeit für einen Positionswechsel.",
        productIds: []
      },
      physical: {
        title: "Bewegung an deine Möglichkeiten anpassen",
        why: "Du hast körperliche Einschränkungen als Hindernis genannt.",
        self: "Wähle nur Bewegungen, die für dich angenehm und geeignet sind. Du musst nicht im Stehen arbeiten.",
        team: "Besprich bei Bedarf individuell passende Anpassungen oder fachliche Beratung.",
        success: "Du findest eine für dich geeignete Möglichkeit, deine Haltung zu verändern.",
        productIds: []
      }
    },
    f12: {
      forget: {
        title: "Bildschirmfreie Anlässe nutzen",
        why: "Du hast angegeben, dass du bildschirmfreie Unterbrechungen während der Arbeit vergisst.",
        self: "Verbinde einen passenden Aufgabenwechsel mit einem kurzen Blick in die Ferne oder einem Gang ohne Bildschirm.",
        team: "Vereinbart alltagstaugliche Übergänge zwischen Bildschirmaufgaben.",
        success: "Du nutzt im Tagesablauf eine passende Gelegenheit ohne Bildschirm.",
        productIds: []
      },
      meetings: {
        title: "Bildschirmfreie Übergänge zwischen Terminen schaffen",
        why: "Du hast aufeinanderfolgende Termine als Hindernis genannt.",
        self: "Bitte um kurze Übergänge zwischen direkt aufeinanderfolgenden Besprechungen.",
        team: "Vereinbart kurze Zeitabstände zwischen aufeinanderfolgenden Videobesprechungen.",
        success: "Zwischen Terminen gibt es eine kurze bildschirmfreie Übergangszeit.",
        productIds: []
      },
      workload: {
        title: "Arbeitsmenge und Prioritäten besprechen",
        why: "Du hast eine hohe Arbeitsmenge oder knappe Fristen genannt.",
        self: "Sprich an, welche Aufgaben Vorrang haben und welche Fristen realistisch sind.",
        team: "Besprecht Arbeitsmenge, Prioritäten und realistische Bearbeitungszeiten.",
        success: "Du weißt, welche Aufgaben Vorrang haben und wann Unterbrechungen möglich sind.",
        productIds: []
      },
      availability: {
        title: "Erreichbarkeit und Übergänge abstimmen",
        why: "Du hast dauerhafte Erreichbarkeit als Hindernis genannt.",
        self: "Prüfe, ob kurze Zeitfenster ohne Bildschirm mit deinen Aufgaben vereinbar sind.",
        team: "Stimmt Erreichbarkeit und Vertretung für kurze Übergänge gemeinsam ab.",
        success: "Du kennst eine realistische Möglichkeit für eine kurze Unterbrechung.",
        productIds: []
      },
      options: {
        title: "Geeignete Unterbrechungen finden",
        why: "Du hast angegeben, dass dir passende Möglichkeiten fehlen.",
        self: "Überlege, welche kurze Tätigkeit ohne Bildschirm sich in deinen Ablauf einfügt.",
        team: "Prüft gemeinsam, welche Arbeitsabläufe kurze Unterbrechungen zulassen.",
        success: "Du hast eine konkrete bildschirmfreie Tätigkeit für deinen Alltag gefunden.",
        productIds: []
      }
    },
    f13: {
      people: {
        title: "Gespräche und Telefonate besser abstimmen",
        why: "Du hast Gespräche oder Telefonate im Raum als Störquelle genannt.",
        self: "Nutze, wenn möglich, einen ruhigeren Platz für Aufgaben, die Konzentration brauchen.",
        team: "Vereinbart Zeiten oder Bereiche für Gespräche und Telefonate, damit konzentriertes Arbeiten möglich ist.",
        success: "Du kannst wichtige Aufgaben zeitweise an einem ruhigeren Ort erledigen.",
        productIds: []
      },
      notifications: {
        title: "Digitale Benachrichtigungen anpassen",
        why: "Du hast digitale Benachrichtigungen als Störquelle genannt.",
        self: "Schalte nicht notwendige Hinweise während einer konzentrierten Arbeitsphase aus.",
        team: "Stimmt gemeinsame Erreichbarkeitsregeln und Zeiten für konzentriertes Arbeiten ab.",
        success: "Nicht notwendige Benachrichtigungen unterbrechen dich seltener.",
        productIds: []
      },
      questions: {
        title: "Zeiten für Rückfragen vereinbaren",
        why: "Du hast spontane Rückfragen als Störquelle genannt.",
        self: "Schlage kurze Zeitfenster für nicht dringende Rückfragen vor.",
        team: "Vereinbart, welche Fragen sofort geklärt werden müssen und welche warten können.",
        success: "Nicht dringende Rückfragen lassen sich bündeln.",
        productIds: []
      },
      switching: {
        title: "Ähnliche Aufgaben bündeln",
        why: "Du hast häufig wechselnde Aufgaben als Störquelle genannt.",
        self: "Bündele, wenn es dein Arbeitsablauf erlaubt, ähnliche Aufgaben.",
        team: "Prüft, ob Aufgaben und Absprachen weniger häufig wechseln können.",
        success: "Du kannst zusammenhängende Aufgaben mit weniger Wechseln bearbeiten.",
        productIds: []
      },
      retreat: {
        title: "Ruhige Arbeitsmöglichkeiten abstimmen",
        why: "Du hast fehlende Rückzugsmöglichkeiten als Hindernis genannt.",
        self: "Prüfe, ob es für konzentrierte Aufgaben einen ruhigeren Platz oder eine passende Zeit gibt.",
        team: "Besprecht nutzbare Rückzugsorte oder gemeinsame Ruhezeiten.",
        success: "Du kennst eine Möglichkeit, bei Bedarf ruhiger zu arbeiten.",
        productIds: []
      }
    },
    f14: {
      notifications: {
        title: "Konzentrationszeiten und Benachrichtigungen abstimmen",
        why: "Du hast digitale Benachrichtigungen als Hindernis für konzentriertes Arbeiten genannt.",
        self: "Schalte nicht notwendige Hinweise für eine passende Arbeitsphase aus.",
        team: "Stimmt Zeiten für konzentriertes Arbeiten und Erreichbarkeit gemeinsam ab.",
        success: "Du kannst eine typische Aufgabe mit weniger digitalen Unterbrechungen bearbeiten.",
        productIds: []
      },
      people: {
        title: "Gespräche und Rückfragen zeitlich abstimmen",
        why: "Du hast Gespräche oder spontane Rückfragen als Hindernis genannt.",
        self: "Schlage Zeiten für nicht dringende Rückfragen vor.",
        team: "Vereinbart Rückfragezeiten und Gesprächsbereiche für konzentriertes Arbeiten.",
        success: "Nicht dringende Gespräche unterbrechen dich seltener.",
        productIds: []
      },
      switching: {
        title: "Aufgabenwechsel verringern",
        why: "Du hast häufig wechselnde Aufgaben als Hindernis genannt.",
        self: "Bündele ähnliche Aufgaben, wenn es dein Arbeitsablauf zulässt.",
        team: "Prüft, ob Prioritäten und Zuständigkeiten klarer abgestimmt werden können.",
        success: "Du kannst ähnliche Aufgaben zusammenhängend erledigen.",
        productIds: []
      },
      retreat: {
        title: "Ruhige Arbeitsphasen ermöglichen",
        why: "Du hast fehlende Rückzugsmöglichkeiten als Hindernis genannt.",
        self: "Prüfe, ob eine ruhigere Zeit oder ein anderer Arbeitsplatz für konzentrierte Aufgaben verfügbar ist.",
        team: "Besprecht Rückzugsmöglichkeiten oder gemeinsame Ruhezeiten.",
        success: "Du kennst eine realistische Möglichkeit für eine ruhigere Arbeitsphase.",
        productIds: []
      },
      workload: {
        title: "Parallele Aufgaben priorisieren",
        why: "Du hast viele parallele Aufgaben als Hindernis genannt.",
        self: "Kläre, welche Aufgabe zuerst erledigt werden soll.",
        team: "Besprecht Arbeitsmenge, Prioritäten und realistische Bearbeitungszeiten.",
        success: "Du weißt, welche Aufgabe Vorrang hat.",
        productIds: []
      }
    },
    f15: {
      meetings: {
        title: "Terminabstände ermöglichen",
        why: "Du hast aufeinanderfolgende Termine als Hindernis genannt.",
        self: "Bitte um kurze Übergänge zwischen direkt aufeinanderfolgenden Besprechungen.",
        team: "Vereinbart kurze Zeitabstände zwischen aufeinanderfolgenden Videobesprechungen.",
        success: "Zwischen Terminen bleibt Zeit für eine kurze Erholung oder Bewegung.",
        productIds: []
      },
      workload: {
        title: "Arbeitsmenge und Fristen abstimmen",
        why: "Du hast hohe Arbeitsmenge oder knappe Fristen als Hindernis genannt.",
        self: "Besprich, welche Aufgaben Vorrang haben und welche Fristen realistisch sind.",
        team: "Stimmt Arbeitsmenge, Prioritäten und realistische Bearbeitungszeiten ab.",
        success: "Die vereinbarten Prioritäten und Fristen lassen kurze Übergänge zu.",
        productIds: []
      },
      unplanned: {
        title: "Ungeplante Aufgaben besser einordnen",
        why: "Du hast ungeplante Aufgaben und Unterbrechungen als Hindernis genannt.",
        self: "Kläre bei neuen Aufgaben, ob sie sofort erledigt werden müssen.",
        team: "Vereinbart, wie ungeplante Aufgaben priorisiert und verteilt werden.",
        success: "Neue Aufgaben verdrängen geplante Arbeit nicht automatisch.",
        productIds: []
      }
    }
  };

  const categories = {
    sitting: { id: "sitting", title: "Sitzen und Arbeitsplatzgestaltung" },
    screen: { id: "screen", title: "Bildschirm, Sehen und Beleuchtung" },
    input: { id: "input", title: "Maus, Tastatur und Laptop" },
    movement: { id: "movement", title: "Bewegung und Erholung" },
    work: { id: "work", title: "Arbeitsumgebung und Arbeitsorganisation" }
  };

  const questions = [
    {
      id: "f1", category: "sitting", type: "equipment",
      shortLabel: "Fußkontakt",
      title: "Kannst du beide Füße vollständig und bequem auf dem Boden oder einer Fußstütze abstellen?",
      help: "Setze dich so hin, wie du normalerweise arbeitest. Achte darauf, ob beide Füße bequem aufliegen und die Sitzkante nicht in die Kniekehlen drückt.",
      answers: equipmentAnswers({
        yesLabel: "Ja, beide Füße",
        yes: "Beide Füße stehen bequem auf dem Boden oder einer Fußstütze.",
        partlyLabel: "Nur ein Fuß oder nicht immer",
        partly: "Ein Fuß hat keinen bequemen Kontakt oder beide Füße liegen nicht immer auf.",
        noLabel: "Nein, kein vollständiger Fußkontakt",
        no: "Beide Füße haben keinen vollständigen, bequemen Kontakt."
      }),
      followUpId: "f1FootContact",
      recommendation: {
        title: "Sitzhöhe und Fußkontakt prüfen",
        why: "Deine Antwort zeigt, dass sich deine Füße nicht immer bequem abstellen lassen.",
        self: "Rutsche an die Rückenlehne und stimme Sitzhöhe und Arbeitshöhe so ab, dass deine Füße bequem aufliegen.",
        success: "Beide Füße stehen bequem auf, ohne dass die Sitzkante in die Kniekehlen drückt.",
        team: "Bitte um Unterstützung beim Anpassen von Stuhl und Tisch, falls die vorhandene Ausstattung nicht passt.",
        productIds: ["footrest"]
      }
    },
    {
      id: "f2", category: "sitting", type: "equipment",
      shortLabel: "Beweglichkeit des Bürostuhls",
      title: "Kannst du deine Sitzposition bequem verändern und dich dabei von deiner Rückenlehne unterstützen lassen?",
      help: "Wechsle kurz zwischen einer aufrechten und einer leicht zurückgelehnten Haltung. Eine einzige starre Sitzhaltung ist nicht das Ziel.",
      answers: equipmentAnswers({
        yes: "Ich kann meine Haltung verändern und die Lehne unterstützt mich.",
        partly: "Ich kann mich bewegen, bekomme aber nicht immer Halt.",
        no: "Die Lehne unterstützt mich beim Haltungswechsel nicht."
      }),
      followUpId: "f2ChairSetup",
      recommendation: {
        title: "Sitzbewegung und Rückenlehne nutzen",
        why: "Du kannst deine Haltung nicht immer bequem verändern oder wirst dabei nicht ausreichend unterstützt.",
        self: "Prüfe die Einstellung der Rückenlehne und wechsle im Arbeitsalltag zwischen passenden Sitzhaltungen.",
        success: "Die Lehne gibt dir in unterschiedlichen Sitzhaltungen Halt, ohne dich auf eine Position festzulegen.",
        team: "Besprich, ob Stuhl und Tisch passend eingestellt sind oder eine andere Sitzmöglichkeit getestet werden kann.",
        productIds: ["activeSeat"]
      }
    },
    {
      id: "f3", category: "sitting", type: "equipment",
      shortLabel: "Unterarmauflage",
      title: "Kannst du deine Unterarme beim Arbeiten ablegen, ohne die Schultern hochzuziehen?",
      help: "Lege die Unterarme auf den Tisch oder vorhandene Armlehnen. Du solltest dafür weder die Schultern anheben noch dich nach vorne beugen müssen.",
      answers: equipmentAnswers({
        yes: "Die Unterarme liegen auf und die Schultern bleiben locker.",
        partly: "Das gelingt mir nur auf einer Seite oder nicht immer.",
        no: "Ich muss die Schultern hochziehen oder die Arme ungestützt halten."
      }),
      recommendation: {
        title: "Arbeits- und Sitzhöhe für eine bequeme Armauflage abstimmen",
        why: "Deine Unterarme lassen sich nicht durchgehend bequem ablegen.",
        self: "Rücke näher an die Arbeitsfläche und prüfe, ob deine Unterarme auf Tisch oder Armlehnen ruhen können.",
        success: "Du kannst die Unterarme ablegen, während die Schultern locker bleiben.",
        team: "Bitte um Prüfung, ob Tischhöhe oder vorhandene Armlehnen zu deiner Arbeitssituation passen.",
        productIds: ["armSupport"]
      }
    },
    {
      id: "f4", category: "screen", type: "equipment",
      shortLabel: "Bildschirmposition",
      title: "Kannst du auf deinen Bildschirm schauen, ohne deinen Kopf dauerhaft unangenehm halten zu müssen?",
      help: "Öffne ein häufig genutztes Dokument und beobachte deine übliche Sitzposition. Achte zum Beispiel darauf, ob du den Kopf dauerhaft zur Seite drehst, das Kinn anhebst, den Kopf stark nach unten neigst oder dich zum Bildschirm vorbeugst. Ein leicht gesenkter Blick ist in Ordnung.",
      answers: equipmentAnswers({
        yes: "Mein Kopf bleibt beim Lesen und Arbeiten entspannt.",
        partly: "Bei manchen Aufgaben halte ich den Kopf ungünstig.",
        no: "Ich muss den Kopf längere Zeit drehen, anheben oder stark senken."
      }),
      recommendation: {
        title: "Bildschirm passend und frontal aufstellen",
        why: "Deine Bildschirmposition führt bei der Arbeit teilweise zu einer ungünstigen Kopfhaltung.",
        self: "Stelle den Hauptbildschirm vor dich und passe Abstand, Höhe und Schriftgröße an.",
        success: "Du kannst den Bildschirm mit entspannter Kopfhaltung und gut lesbarer Schrift ansehen.",
        team: "Sprich an, wenn Bildschirm oder Arbeitsfläche nicht passend angeordnet werden können.",
        productIds: []
      }
    },
    {
      id: "f5", category: "screen", type: "equipment",
      shortLabel: "Lesbarkeit",
      title: "Kannst du Texte und Zahlen auf deinem Bildschirm gut lesen, ohne dich nach vorne beugen zu müssen?",
      help: "Prüfe ein Dokument oder eine typische Anwendung in deiner üblichen Arbeitsposition. Achte darauf, ob du zum Lesen näher heranrücken musst.",
      answers: equipmentAnswers({
        yes: "Ich kann die Inhalte entspannt aus meiner üblichen Position lesen.",
        partly: "Bei einzelnen Inhalten beuge ich mich nach vorne.",
        no: "Ich muss mich häufig nach vorne beugen, um Inhalte zu lesen."
      }),
      recommendation: {
        title: "Lesbarkeit direkt am Bildschirm verbessern",
        why: "Du beugst dich zum Lesen von Inhalten teilweise nach vorne.",
        self: "Vergrößere Schrift oder Darstellung und prüfe einen passenden Bildschirmabstand.",
        success: "Du kannst Texte aus einer entspannten Haltung lesen, ohne näher an den Bildschirm zu rücken.",
        team: "Bitte um Unterstützung, wenn betriebliche Programme oder Geräte eine gut lesbare Darstellung erschweren.",
        productIds: []
      }
    },
    {
      id: "f6", category: "screen", type: "equipment",
      shortLabel: "Beleuchtung und Blendung",
      title: "Ist dein Arbeitsplatz ausreichend beleuchtet, ohne dass Blendung oder Spiegelungen stören?",
      help: "Achte auf Fenster, Leuchten und Reflexionen am Bildschirm. Auch Unterlagen sollten bei deiner üblichen Beleuchtung gut lesbar sein.",
      answers: equipmentAnswers({
        yes: "Ich kann gut sehen und werde nicht durch Blendung gestört.",
        partly: "Zu bestimmten Zeiten oder bei einzelnen Aufgaben stört mich das Licht.",
        no: "Zu wenig Licht, Blendung oder Spiegelungen erschweren mir die Arbeit."
      }),
      followUpId: "f6Lighting",
      recommendation: {
        title: "Licht und Bildschirmposition aufeinander abstimmen",
        why: "Die Beleuchtung oder Reflexionen beeinträchtigen deine Arbeit teilweise.",
        self: "Verändere testweise die Position von Bildschirm, Unterlagen oder Lichtquelle und prüfe die Wirkung zu unterschiedlichen Tageszeiten.",
        success: "Bildschirm und Unterlagen bleiben gut lesbar, ohne dass direkte Blendung oder störende Reflexionen auftreten.",
        team: "Besprich notwendige Anpassungen an Beleuchtung, Fensterbeschattung oder Arbeitsplatzanordnung.",
        productIds: []
      }
    },
    {
      id: "f7", category: "input", type: "equipment",
      shortLabel: "Mausbedienung",
      title: "Kannst du deine Maus bequem bedienen, ohne den Arm weit vom Körper wegführen zu müssen?",
      help: "Bewege die Maus wie bei einer typischen Aufgabe. Achte darauf, ob die Maus nahe an der Tastatur liegt und dein Oberarm entspannt bleibt.",
      answers: equipmentAnswers({
        yes: "Die Maus liegt nah und lässt sich bequem bedienen.",
        partly: "Ich greife gelegentlich weit oder die Bedienung ist nicht immer bequem.",
        no: "Die Maus liegt zu weit entfernt oder lässt sich für mich nicht bequem bedienen."
      }),
      followUpId: "f7Mouse",
      recommendation: {
        title: "Maus nah am Körper positionieren und Bedienung prüfen",
        why: "Du kannst die Maus nicht immer bequem und körpernah bedienen.",
        self: "Lege die Maus nahe neben die Tastatur und prüfe, ob dein Oberarm beim Bedienen entspannt bleibt.",
        success: "Du erreichst die Maus ohne weites Greifen und kannst sie mit angenehmer Handhaltung bedienen.",
        team: "Besprich, ob eine andere Mausform oder ein alternatives Zeigegerät zum Ausprobieren verfügbar ist.",
        productIds: ["mouseShape", "trackball"]
      }
    },
    {
      id: "f8", category: "input", type: "equipment",
      shortLabel: "Tastatur und Handhaltung",
      title: "Kannst du mit entspannten Händen und weitgehend geraden Handgelenken tippen?",
      help: "Tippe einen kurzen Satz. Achte darauf, ob die Tastatur nah genug liegt und deine Handgelenke nicht deutlich nach oben, unten oder zur Seite abknicken.",
      answers: equipmentAnswers({
        yes: "Meine Hände bleiben locker und die Handgelenke weitgehend gerade.",
        partly: "Beim Tippen knicken meine Handgelenke gelegentlich ab.",
        no: "Ich kann beim Tippen keine bequeme Handhaltung finden."
      }),
      recommendation: {
        title: "Tastaturposition und Handhaltung verbessern",
        why: "Deine Hände oder Handgelenke sind beim Tippen nicht immer entspannt.",
        self: "Rücke die Tastatur näher heran und prüfe, ob du mit lockeren Schultern und geraden Handgelenken tippen kannst.",
        success: "Du kannst die Tastatur bedienen, ohne die Handgelenke deutlich abzuknicken oder die Schultern anzuspannen.",
        team: "Sprich über eine andere Tastaturanordnung, falls die aktuelle Tastatur deine Haltung einschränkt.",
        productIds: ["splitKeyboard"]
      }
    },
    {
      id: "f9", category: "input", type: "equipment",
      shortLabel: "Laptop-Arbeitsplatz",
      title: "Wenn du länger am Laptop arbeitest: Kannst du den Bildschirm unabhängig von der Tastatur aufstellen?",
      help: "Eine getrennte Positionierung gelingt zum Beispiel mit Laptopständer sowie externer Tastatur und Maus. Wenn du nicht länger am Laptop arbeitest, wähle „Betrifft mich nicht“.",
      answers: [
        ...equipmentAnswers({
          yes: "Bildschirm, Tastatur und Maus lassen sich passend anordnen.",
          partly: "Ich kann die Geräte nur teilweise getrennt positionieren.",
          no: "Ich arbeite längere Zeit nur mit Bildschirm und Tastatur des Laptops."
        }),
        { id: "na", label: "Betrifft mich nicht", detail: "Ich arbeite nicht länger am Laptop.", rating: "na" }
      ],
      recommendation: {
        title: "Laptop-Bildschirm und Eingabegeräte getrennt positionieren",
        why: "Bei längerer Laptop-Arbeit können Bildschirm und Tastatur nicht unabhängig voneinander eingestellt werden.",
        self: "Stelle den Laptop-Bildschirm separat auf und platziere eine externe Tastatur und Maus so, dass du sie bequem erreichst.",
        success: "Der Bildschirm steht passend, während Tastatur und Maus bequem bedienbar bleiben.",
        team: "Bitte um geeignete Zusatzausstattung, wenn du regelmäßig länger am Laptop arbeitest.",
        productIds: ["laptopStand", "desktopSet"]
      }
    },
    {
      id: "f10", category: "movement", type: "habit",
      shortLabel: "Wechsel der Sitzhaltung",
      title: "Veränderst du während der Arbeit regelmäßig deine Sitzhaltung?",
      help: "Denke an deinen letzten typischen Arbeitstag. Ist deine Sitzhaltung dabei immer gleich geblieben oder hast du sie zwischendurch verändert? Zum Beispiel kannst du dich einmal anlehnen, später wieder aufrechter sitzen oder deine Beine anders positionieren. Es gibt keinen vorgeschriebenen Sitz-Steh-Rhythmus.",
      answers: frequencyAnswers({
        always: "Ich habe meine Sitzhaltung im Tagesverlauf fast immer verändert.",
        often: "An den meisten Arbeitstagen habe ich meine Sitzhaltung mehrmals verändert.",
        sometimes: "Ich habe meine Sitzhaltung nur manchmal verändert.",
        rarely: "Ich saß meist lange in derselben Haltung."
      }),
      recommendation: {
        title: "Haltungswechsel im Arbeitsalltag erleichtern",
        why: "Du bleibst längere Zeit in derselben Sitzhaltung.",
        self: "Nutze passende Gelegenheiten, um die Sitzposition bequem zu verändern.",
        success: "Du kannst während deiner Aufgaben ohne großen Aufwand zwischen Sitzhaltungen wechseln.",
        team: "Besprich, ob Arbeitsabläufe und Ausstattung natürliche Haltungswechsel ermöglichen.",
        productIds: ["seatCushion"]
      }
    },
    {
      id: "f11", category: "movement", type: "habit",
      shortLabel: "Sitzunterbrechungen",
      title: "Unterbrichst du längere Sitzphasen, indem du aufstehst oder dich bewegst?",
      help: "Denke an deinen letzten typischen Arbeitstag. Es gibt keinen festen Wechselrhythmus, der für alle gilt. Überlege, ob du zwischendurch aufgestanden bist oder dich bewegt hast.",
      answers: frequencyAnswers({
        always: "Ich unterbreche längere Sitzphasen fast immer durch Aufstehen oder Bewegung.",
        often: "An den meisten Arbeitstagen gelingt mir das mehrmals.",
        sometimes: "Ich unterbreche längere Sitzphasen nur manchmal.",
        rarely: "Ich sitze meist längere Zeit ohne Unterbrechung.",
        unsure: "Ich habe bisher nicht darauf geachtet."
      }),
      followUpId: "f11Movement",
      recommendation: {
        title: "Bewegung in passende Arbeitsabläufe einbauen",
        why: "Längere Sitzphasen werden bei dir nicht immer durch Bewegung unterbrochen.",
        self: "Nutze passende Aufgaben für einen kurzen Gang oder erledige einzelne Tätigkeiten im Stehen, wenn das zu deiner Arbeit passt.",
        success: "Du findest im typischen Arbeitstag passende Gelegenheiten, die Sitzposition zu verlassen oder dich zu bewegen.",
        team: "Besprich, ob Termine, Aufgabenverteilung oder Ausstattung kurze Bewegungswechsel zulassen.",
        productIds: ["deskBike", "standingMat"]
      }
    },
    {
      id: "f12", category: "movement", type: "habit",
      shortLabel: "Bildschirmfreie Unterbrechungen",
      title: "Unterbrichst du längere Bildschirmphasen durch Tätigkeiten oder Pausen ohne Bildschirm?",
      help: "Denke an deinen letzten typischen Arbeitstag. Beispiele sind ein kurzer Gang, ein Gespräch abseits des Monitors oder ein Blick in die Ferne. Der Wechsel vom Computer zum Smartphone zählt nicht als bildschirmfreie Unterbrechung.",
      answers: frequencyAnswers({
        always: "Ich unterbreche längere Bildschirmphasen fast immer durch eine Tätigkeit oder Pause ohne Bildschirm.",
        often: "An den meisten Arbeitstagen gelingt mir das mehrmals.",
        sometimes: "Ich unterbreche längere Bildschirmphasen nur manchmal.",
        rarely: "Ich arbeite meist lange ohne Unterbrechung am Bildschirm."
      }),
      followUpId: "f12Breaks",
      recommendation: {
        title: "Bildschirmphasen durch passende Tätigkeiten unterbrechen",
        why: "Längere Bildschirmphasen werden nicht immer durch Tätigkeiten oder Pausen ohne Bildschirm unterbrochen.",
        self: "Verbinde passende Aufgaben mit einem kurzen Gang oder einer Tätigkeit abseits des Bildschirms.",
        success: "Du findest im Tagesablauf Gelegenheiten, den Blick und die Tätigkeit vom Bildschirm zu lösen.",
        team: "Sprich an, wenn Termine oder Arbeitsmenge kaum Spielraum für kurze Unterbrechungen lassen.",
        productIds: []
      }
    },
    {
      id: "f13", category: "work", type: "habit",
      shortLabel: "Geräuschbelastung",
      title: "Kannst du deine Aufgaben erledigen, ohne häufig durch störende Geräusche unterbrochen zu werden?",
      help: "Denke an deinen letzten typischen Arbeitstag und an Aufgaben, bei denen du lesen, schreiben oder nachdenken musst. Berücksichtige Gespräche, Telefonate und andere Geräuschquellen.",
      answers: frequencyAnswers({
        always: "Ich kann fast immer ohne störende Geräusche arbeiten.",
        often: "An den meisten Arbeitstagen gelingt mir das.",
        sometimes: "Nur bei einem Teil meiner Aufgaben gelingt mir das.",
        rarely: "Ich kann nur selten ohne störende Geräusche arbeiten."
      }),
      followUpId: "f13Noise",
      recommendation: {
        title: "Störende Geräuschquellen gezielt angehen",
        why: "Geräusche unterbrechen deine Aufgaben zumindest gelegentlich.",
        self: "Prüfe, ob ein ruhigerer Platz oder zeitweise ausgeschaltete Benachrichtigungen helfen.",
        success: "Du kannst wichtige Aufgaben erledigen, ohne häufig durch die genannten Geräusche unterbrochen zu werden.",
        team: "Besprich Ruhezeiten, Rückzugsmöglichkeiten oder Vereinbarungen zu Gesprächen und Telefonaten.",
        productIds: ["noiseHeadset", "noiseHeadsetAlt"]
      }
    },
    {
      id: "f14", category: "work", type: "habit",
      shortLabel: "Konzentration",
      title: "Wie häufig kannst du dich bei deiner Arbeit ausreichend lange auf eine Aufgabe konzentrieren?",
      help: "Denke an deinen letzten typischen Arbeitstag und an Aufgaben, für die du dich eine Weile konzentrieren musst. Es geht darum, wie häufig dir das im Arbeitsalltag gelingt, nicht darum, immer störungsfrei zu arbeiten.",
      answers: frequencyAnswers({
        always: "Ich kann mich fast immer ausreichend lange konzentrieren.",
        often: "Bei den meisten Aufgaben gelingt mir das.",
        sometimes: "Nur bei einem Teil meiner Aufgaben gelingt mir das.",
        rarely: "Ich kann mich nur selten ausreichend lange konzentrieren."
      }),
      followUpId: "f14Focus",
      recommendation: {
        title: "Zusammenhängende Zeit für konzentrierte Aufgaben schaffen",
        why: "Du hast nicht immer ausreichend lange Gelegenheit, dich auf eine Aufgabe zu konzentrieren.",
        self: "Bündele ähnliche Aufgaben und reduziere während einer Arbeitsphase vermeidbare digitale Hinweise.",
        success: "Du kannst eine typische Aufgabe für die nötige Zeit bearbeiten, ohne häufig den Fokus wechseln zu müssen.",
        team: "Sprich über Erreichbarkeit, Rückfragen und Zeiten für ungestörte Aufgaben.",
        productIds: []
      }
    },
    {
      id: "f15", category: "work", type: "habit",
      shortLabel: "Zeit für Bewegung und Erholung",
      title: "Lassen deine Arbeitsaufgaben und Termine ausreichend Spielraum für kurze Erholungsphasen und Bewegung?",
      help: "Denke an deinen letzten typischen Arbeitstag. Es geht darum, ob Aufgaben und Termine kurze Erholungsphasen und Bewegung ermöglicht haben – ohne einen festen Pausenrhythmus vorauszusetzen.",
      answers: frequencyAnswers({
        always: "Meine Aufgaben und Termine ermöglichen mir fast immer kurze Erholungsphasen.",
        often: "An den meisten Arbeitstagen ist dafür ausreichend Spielraum.",
        sometimes: "Nur an einem Teil der Arbeitstage bleibt dafür Zeit.",
        rarely: "Meine Aufgaben und Termine lassen meist kaum Spielraum."
      }),
      followUpId: "f15Workload",
      recommendation: {
        title: "Erholung und Bewegung in die Arbeitsplanung einbeziehen",
        why: "Arbeitsmenge oder Termine lassen dir nicht immer ausreichend Spielraum.",
        self: "Prüfe, ob du zwischen passenden Aufgaben kurze Übergänge ohne Bildschirm einplanen kannst.",
        success: "Dein typischer Arbeitstag enthält realistische Gelegenheiten für kurze Erholung und Bewegung.",
        team: "Besprich Terminabstände, Arbeitsmenge und Prioritäten mit deinem Team oder deiner Führungskraft.",
        productIds: []
      }
    }
  ];

  const products = {
    footrest: {
      label: "Fußstütze",
      href: "https://ergo-thek.booqableshop.com/products/04-fussstutze-ergo-finland",
      why: "Sie kann geprüft werden, wenn nach passender Sitz- und Arbeitshöhe weiterhin kein bequemer Fußkontakt möglich ist.",
      before: "Sitz- und Tischhöhe passend einstellen.",
      trial: "Probiere die Fußstütze in deiner üblichen Sitzposition aus.",
      fit: "Beide Füße ruhen bequem und deine Sitzhaltung bleibt entspannt."
    },
    activeSeat: {
      label: "Bewegliche Sitzmöglichkeit",
      href: "https://ergo-thek.booqableshop.com/products/01-freischwingender-hocker-aeris",
      why: "Eine alternative Sitzmöglichkeit kann helfen zu prüfen, ob du dich während der Arbeit leichter bewegst.",
      before: "Prüfe, ob Sitzhöhe und Arbeitsfläche dafür geeignet sind.",
      trial: "Teste sie bei einer passenden Aufgabe zusätzlich zu deinem gewohnten Stuhl.",
      fit: "Du kannst stabil arbeiten und deine Haltung angenehm verändern."
    },
    armSupport: {
      label: "Unterarmstütze",
      href: "https://ergo-thek.booqableshop.com/products/07-unterarmstutze-io-rest",
      why: "Eine Stütze kann geprüft werden, wenn die Unterarme trotz passend eingestellter Arbeitshöhe nicht bequem aufliegen.",
      before: "Tischhöhe, Sitzposition und Abstand zur Arbeitsfläche prüfen.",
      trial: "Teste die Stütze an deinem Arbeitsplatz bei einer typischen Tätigkeit.",
      fit: "Die Unterarme ruhen bequem und deine Schultern bleiben locker."
    },
    laptopStand: {
      label: "Laptopständer mit externer Tastatur und Maus",
      href: "https://ergo-thek.booqableshop.com/products/06-organizer-mit-laptopstander-gustav",
      why: "Ein Laptopständer kann den Bildschirm unabhängig von der Tastatur positionierbar machen.",
      before: "Eine separate Tastatur und Maus müssen vorhanden sein oder mitgenutzt werden.",
      trial: "Stelle den Bildschirm passend auf und positioniere Tastatur sowie Maus bequem davor.",
      fit: "Der Bildschirm steht passend und du erreichst die Eingabegeräte ohne weites Greifen."
    },
    desktopSet: {
      label: "Bildschirm mit separater Tastatur und Maus",
      href: "https://ergo-thek.booqableshop.com/products/05-desktop-paket-microsoft",
      why: "Getrennte Geräte können die Position von Bildschirm und Eingabemitteln unabhängig voneinander machen.",
      before: "Prüfe, welche Geräte du bereits nutzt und was dir tatsächlich fehlt.",
      trial: "Ordne Bildschirm, Tastatur und Maus für eine typische längere Laptop-Aufgabe an.",
      fit: "Bildschirm und Eingabegeräte lassen sich passend und bequem positionieren."
    },
    mouseShape: {
      label: "Alternative Mausform",
      href: "https://ergo-thek.booqableshop.com/products/09-ergo-maus-medium-cherry",
      why: "Eine andere Mausform ist einen Vergleich wert, wenn die bisherige Form oder der Griff unangenehm ist.",
      before: "Mausposition und Handhaltung prüfen; eine andere Form ist nicht automatisch passender.",
      trial: "Probiere die Maus bei einer typischen Aufgabe aus.",
      fit: "Du kannst sie locker greifen und präzise bedienen, ohne dass Hand oder Arm unangenehm werden."
    },
    trackball: {
      label: "Trackball",
      href: "https://ergo-thek.booqableshop.com/products/13-trackball-maus-logitech",
      why: "Ein Trackball ist eine alternative Zeigegeräteform, die du mit deiner üblichen Maus vergleichen kannst.",
      before: "Prüfe, ob die Bedienart zu deinen Aufgaben passt.",
      trial: "Teste die Bedienung in einer typischen Anwendung; die Eingewöhnung kann unterschiedlich sein.",
      fit: "Du kannst Aufgaben zuverlässig und angenehm erledigen."
    },
    splitKeyboard: {
      label: "Geteilte Tastatur",
      href: "https://ergo-thek.booqableshop.com/products/split-break-tastatur-r-go",
      why: "Eine alternative Tastaturanordnung kann einen Vergleich ermöglichen, wenn die Handhaltung auf der bisherigen Tastatur unangenehm ist.",
      before: "Tastaturposition und Tischhöhe prüfen; eine andere Tastatur ist nicht für alle passend.",
      trial: "Probiere sie bei einer typischen Aufgabe aus und plane Zeit zur Eingewöhnung ein.",
      fit: "Du kannst entspannt tippen und erreichst die Tasten sicher."
    },
    seatCushion: {
      label: "Bewegliches Sitzkissen",
      href: "https://ergo-thek.booqableshop.com/products/10-balancekissen-medium-large-vluv-pil-ped",
      why: "Ein bewegliches Sitzkissen ist eine mögliche Sitzvariante, die du auf Stabilität und Komfort prüfen kannst.",
      before: "Prüfe, ob es mit deinem Stuhl und deiner Tätigkeit sicher nutzbar ist.",
      trial: "Teste es zunächst kurz bei einer passenden Aufgabe.",
      fit: "Du sitzt stabil und kannst dich bequem bewegen."
    },
    deskBike: {
      label: "Schreibtischfahrrad",
      href: "https://ergo-thek.booqableshop.com/products/18-schreibtischfahrrad-deskbike",
      why: "Wenn eine passende Nutzungssituation besteht, lässt sich damit eine alternative Bewegungsmöglichkeit am Arbeitsplatz ausprobieren.",
      before: "Kläre, ob Platz, Arbeitsaufgabe und sichere Nutzung dafür geeignet sind.",
      trial: "Probiere es unter realen Arbeitsbedingungen mit einer geeigneten Aufgabe aus.",
      fit: "Du kannst dich bewegen, ohne dass sich Haltung, Sicherheit oder Aufgabenbearbeitung verschlechtern."
    },
    standingMat: {
      label: "Stehmatte",
      href: "https://ergo-thek.booqableshop.com/products/11-bodenmatte-ergo-finland",
      why: "Eine geeignete Bodenmatte kann beim gelegentlichen Arbeiten im Stehen als alternative Standfläche ausprobiert werden.",
      before: "Prüfe zuerst, ob du an deinem Arbeitsplatz sicher und passend im Stehen arbeiten kannst.",
      trial: "Probiere die Matte bei einer kurzen, geeigneten Tätigkeit aus.",
      fit: "Du stehst sicher und empfindest die Standfläche als angenehm."
    },
    noiseHeadset: {
      label: "Kopfhörer mit Geräuschunterdrückung",
      href: "https://ergo-thek.booqableshop.com/products/23-headset-adapt-660-sennheiser-epos",
      why: "Geräuschunterdrückung kann als eine Möglichkeit ausprobiert werden, wenn Lärm die Konzentration stört.",
      before: "Ruhigere Arbeitsbereiche und organisatorische Maßnahmen zuerst prüfen; wichtige Umgebungsgeräusche müssen wahrnehmbar bleiben.",
      trial: "Teste die Geräuschreduzierung bei geeigneten Aufgaben und achte auf die Wahrnehmung deiner Umgebung.",
      fit: "Du kannst dich besser auf die Aufgabe konzentrieren und bleibst sicher erreichbar."
    },
    noiseHeadsetAlt: {
      label: "Kopfhörer mit einstellbarer Geräuschunterdrückung",
      href: "https://ergo-thek.booqableshop.com/products/headset-quietcomfort-bose",
      why: "Sie bieten eine weitere Möglichkeit, Geräuschunterdrückung in einer passenden Arbeitsumgebung auszuprobieren.",
      before: "Ruhigere Arbeitsplätze und Teamvereinbarungen zuerst berücksichtigen.",
      trial: "Prüfe, ob der passende Hörmodus deine Konzentration unterstützt, ohne wichtige Umgebungsgeräusche auszublenden.",
      fit: "Du kannst konzentriert arbeiten und hörst notwendige Hinweise aus deiner Umgebung."
    }
  };

  const sources = [
    {
      group: "Arbeitsschutzanforderungen",
      items: [
        { title: "Arbeitsstättenverordnung, Anhang 6: Maßnahmen zur Gestaltung von Bildschirmarbeitsplätzen", href: "https://www.gesetze-im-internet.de/arbst_ttv_2004/anhang.html" },
        { title: "BAuA: ASR A6 Bildschirmarbeit (2024)", href: "https://www.baua.de/DE/Angebote/Regelwerk/ASR/ASR-A6" },
        { title: "DGUV Information 215-410: Bildschirm- und Büroarbeitsplätze – Leitfaden für die Gestaltung", href: "https://publikationen.dguv.de/regelwerk/dguv-informationen/409/bildschirm-und-bueroarbeitsplaetze-leitfaden-fuer-die-gestaltung" }
      ]
    },
    {
      group: "Wissenschaftliche Übersichten und Studien",
      items: [
        { title: "WHO (2020): Guidelines on physical activity and sedentary behaviour", href: "https://www.who.int/publications/i/item/9789240015128" },
        { title: "Silva et al. (2025): The Impact of Sit-Stand Desks on Full-Day and Work-Based Sedentary Behavior of Office Workers", href: "https://doi.org/10.1177/00187208241305591" },
        { title: "Waongenngarm et al. (2021): Effects of an active break and postural shift intervention", href: "https://doi.org/10.5271/sjweh.3949" },
        { title: "Channak et al. (2024): The effectiveness of a dynamic seat cushion", href: "https://doi.org/10.5271/sjweh.4184" },
        { title: "Hoe et al. (2018): Ergonomic interventions for preventing work-related musculoskeletal disorders of the upper limb and neck among office workers", href: "https://doi.org/10.1002/14651858.CD008570.pub3" },
        { title: "Luger et al. (2025): Work-break interventions for preventing musculoskeletal symptoms and disorders in healthy workers", href: "https://doi.org/10.1002/14651858.CD012886.pub3" },
        { title: "Brakenridge et al. (2026): Do fixed or personalised sit-stand desk ratios improve lower back pain?", href: "https://doi.org/10.1016/j.apergo.2025.104670" }
      ]
    }
  ];

  window.CHECKUP_DATA = Object.freeze({
    categories,
    questions,
    followUps,
    causeRecommendations,
    products,
    sources,
    quickQuestionIds: ["f1", "f3", "f4", "f5", "f7", "f8", "f11", "f12", "f13", "f15"],
    contextOptions: [
      { id: "office", label: "Im Büro meines Betriebs" },
      { id: "home", label: "Im Homeoffice" },
      { id: "changing", label: "An wechselnden Arbeitsplätzen" },
      { id: "mobile", label: "Unterwegs oder mobil" },
      { id: "none", label: "Keine Angabe" }
    ]
  });
})();
