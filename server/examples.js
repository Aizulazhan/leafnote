// Legacy rows were backdated by a fixed number of hours at first visit.
export const examples = [
  ['Work', 'Website redesign', 'Simplify the homepage, refine the color palette, and explore a more playful direction for the illustrations.', 2],
  ['Travel', 'Kyoto in spring', 'Walk the Philosopher’s Path early in the morning. Stop for matcha in Uji and visit the little pottery shops in Higashiyama.', 5],
  ['Personal', 'Sunday reset', '•  Pick up fresh flowers\n•  Plan meals for the week\n•  Take a long walk by the lake', 7],
  ['Ideas', 'Creative sparks', 'A tiny app that turns daily journal entries into a garden. Each entry grows a new plant based on your mood.', 26],
  ['Personal', 'Reading list', '1.  The Creative Act — Rick Rubin\n2.  Just Kids — Patti Smith\n3.  Piranesi — Susanna Clarke', 49],
  ['Work', 'Team standup', 'Share the new prototypes with the team and collect feedback on the onboarding flow before Friday.', 55],
  ['Travel', 'Weekend packing list', 'Camera, spare film, linen shirts, a light jacket and the pocket map from last summer.', 80],
  ['Ideas', 'Balcony garden', 'Try a vertical herb planter by the kitchen door. Start with basil, thyme and a few pots of mint.', 105],
  ['Personal', 'Lemon pasta', 'Save a cup of pasta water. Stir lemon zest, butter and parmesan into the warm spaghetti until glossy.', 145]
]

// Old releases wrote both timestamps at the same backdated instant. Require
// multiple distinct templates that reconstruct the same visit to the millisecond.
// A lone matching copy could be a real note, so leave it alone.
const cleanup = `
  WITH templates(category, title, content, pinned, age) AS (
    VALUES ${examples.map(() => '(?, ?, ?, ?, ?)').join(', ')}
  ), matches AS (
    SELECT n.id, n.createdAt + t.age AS visit, t.age, n.updatedAt = n.createdAt AS untouched
    FROM notes n JOIN templates t USING (category, title, content, pinned)
    WHERE n.notebook = ?
  )
  DELETE FROM notes WHERE id IN (
    SELECT id FROM matches WHERE untouched AND visit IN (
      SELECT visit FROM matches GROUP BY visit HAVING count(DISTINCT age) >= 2
    )
  )`
const params = examples.flatMap(([category, title, content, hours], i) =>
  [category, title, content, Number(i < 2), hours * 3600000])

export async function removeLegacyExamples(db, notebook) {
  await db.query(cleanup, [...params, notebook])
}
