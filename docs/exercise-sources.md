# Nieuwe bron voor trainingsoefeningen

De bibliotheek is een catalogus van **bronnen**. KNVB Rinus is de eerste bron. Een extra bron is een statisch pakket: geen live request in de app, wel dezelfde filters, detailweergave en (optioneel) de trainingsgenerator.

`Voorbeeldbron` is het referentiepakket: twee eigen drills, buiten de generator. `Doordebenen` is de eerste echte extra bron (JO11–JO13).

## Bron toevoegen

1. Kopieer `src/data/sources/voorbeeldbron.js` naar bijvoorbeeld `src/data/sources/clubHandboek.js`.
2. Pas `id`, `label` en `attribution` aan. `id` is kebab-case en wordt het verplichte voorvoegsel van elke oefening-id (`club-handboek-rondo`).
3. Zet `includeInEngine` op `true` als de generator en de AI-coach uit dit pakket mogen kiezen. `false` houdt de drills alleen in de bibliotheek.
4. Registreer de export in `EXERCISE_SOURCES` in `src/data/exercises.js`.

```js
export const clubHandboekSource = defineExerciseSource({
  id: 'club-handboek',
  label: 'Clubhandboek',
  attribution: 'Clubhandboek',
  homepage: 'https://example.com/handboek', // optioneel, knop in het detail
  includeInEngine: false,
  exercises: [
    {
      id: 'club-handboek-rondo',
      title: 'Rondo 4 tegen 1',
      category: 'techniek', // warming-up | techniek | tactiek | conditie | partijvorm | afsluiting
      durationMin: 10,
      ageGroups: ['O11', 'O12', 'O13'],
      minKnvbLevel: 1,
      maxKnvbLevel: 7,
      minPlayers: 5,
      maxPlayers: 10,
      description: '…',
      setup: '…',
      rules: ['Twee aanrakingen.'],
      activities: ['Passen'], // zelfde activiteitenfilter als Rinus
      customSvg: null,        // optioneel inline SVG (data-URL), zoals een eigen oefening
      externalUrl: null,      // optioneel, wint van homepage
    },
  ],
})
```

Gereserveerde ids: `custom`, `generated`, `library`, `rinus`. Die horen bij eigen oefeningen en de AI-coach, niet bij een pakket.

## Wat een bron wel en niet krijgt

| | KNVB Rinus | Nieuwe bron | Eigen oefening |
|---|---|---|---|
| Waar | `exercises.js` + importscripts | `src/data/sources/<naam>.js` | localStorage per team |
| Id | bestaand, geen verplicht voorvoegsel | `${sourceId}-…` | `custom-…` |
| Rinus-pagina, SVG-CDN, ratings | ja | nee | nee |
| Bibliotheekfilter **Bron** | ja | ja | ja (`Eigen oefening`) |
| Generator / AI-retrieval | ja | alleen bij `includeInEngine: true` | nee (handmatig) |

Een oefening zonder Rinus-id krijgt geen link naar rinus.knvb.nl. Een `homepage` of `externalUrl` wordt de knop **Bekijk bij de bron**.

Activiteiten komen in het bestaande filter via `activities`. Rinus blijft `rinusActivities` gebruiken; beide tellen mee.

## Doordebenen

Bron voor O11, O12 en O13, geïndexeerd vanaf:

- https://www.doordebenen.nl/voetbaloefeningen/jo11/
- https://www.doordebenen.nl/voetbaloefeningen/jo12/
- https://www.doordebenen.nl/voetbaloefeningen/jo13/

Dezelfde titel op meerdere pagina’s wordt één oefening met die leeftijden. In de bibliotheek staat een korte eigen samenvatting. Het schema is de afbeelding op Doordebenen (bijvoorbeeld `Tic-Tac-Toe.png`); het bestand zelf blijft daar staan. De detailknop opent hun pagina of PDF. `includeInEngine` staat uit, zodat automatisch plannen op KNVB Rinus blijft.

```bash
npm run import:doordebenen
```

Het script schrijft alleen titel, leeftijd, rubriek en link naar `src/data/sources/doordebenen.generated.js`. Een nieuwe titel heeft daarna een regel in `doordebenenSummaries.js`.

## Importscripts

`scripts/import-rinus-exercises.mjs` ontdubbelt alleen tegen de KNVB-bron. Drills uit een andere bron blijven buiten die sync.

Eigen oefeningen blijven de runtime-bron. Die voeg je niet als bestand toe: coaches maken ze in **Training → bibliotheek → Eigen oefening**.
