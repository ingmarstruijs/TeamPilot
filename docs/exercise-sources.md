# Nieuwe bron voor trainingsoefeningen

De bibliotheek is een catalogus van **bronnen**. KNVB Rinus is de bron voor **Training maken** en de AI-coach. Een extra bron is een statisch pakket: geen live request in de app, wel dezelfde filters en detailweergave. Die drills kies je zelf; ze blijven staan als je daarna de rest laat aanvullen.

`Doordebenen` is de extra bron voor JO11–JO13.

## Bron toevoegen

1. Maak `src/data/sources/clubHandboek.js` naar het voorbeeld hieronder. `src/data/sources/doordebenen.js` is het uitgewerkte pakket.
2. Zet `id`, `label` en `attribution`. `id` is kebab-case en wordt het verplichte voorvoegsel van elke oefening-id (`club-handboek-rondo`).
3. Registreer de export in `EXERCISE_SOURCES` in `src/data/exercises.js`.

```js
export const clubHandboekSource = defineExerciseSource({
  id: 'club-handboek',
  label: 'Clubhandboek',
  attribution: 'Clubhandboek',
  homepage: 'https://example.com/handboek', // optioneel, knop in het detail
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
| Generator / AI-retrieval | ja | nee, alleen handmatig in de sessie | nee (handmatig) |

Een oefening zonder Rinus-id krijgt geen link naar rinus.knvb.nl. Een `homepage` of `externalUrl` wordt de knop **Bekijk bij de bron**.

Activiteiten komen in het bestaande filter via `activities`. Rinus blijft `rinusActivities` gebruiken; beide tellen mee.

## Doordebenen

Bron voor O11, O12 en O13, geïndexeerd vanaf:

- https://www.doordebenen.nl/voetbaloefeningen/jo11/
- https://www.doordebenen.nl/voetbaloefeningen/jo12/
- https://www.doordebenen.nl/voetbaloefeningen/jo13/

Dezelfde titel op meerdere pagina’s wordt één oefening met die leeftijden. In de bibliotheek staat een korte eigen samenvatting. Het schema is de afbeelding op Doordebenen (bijvoorbeeld `Tic-Tac-Toe.png`); het bestand zelf blijft daar staan. De detailknop opent hun pagina of PDF. Automatisch plannen blijft op KNVB Rinus.

```bash
npm run import:doordebenen
```

Het script schrijft alleen titel, leeftijd, rubriek en link naar `src/data/sources/doordebenen.generated.js`. Een nieuwe titel heeft daarna een regel in `doordebenenSummaries.js`.

## Importscripts

`scripts/import-rinus-exercises.mjs` ontdubbelt alleen tegen de KNVB-bron. Drills uit een andere bron blijven buiten die sync.

Eigen oefeningen blijven de runtime-bron. Die voeg je niet als bestand toe: coaches maken ze in **Training → bibliotheek → Eigen oefening**.
