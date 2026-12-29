import type { DietJuice, DishKind, Menu } from './types'

/** Makes common spellings match: biryani, shwarma, kebab. */
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/bir+iy?ani|biryani/g, 'biriyani')
    .replace(/shwarma|shawerma/g, 'shawarma')
    .replace(/kebab/g, 'kabab')

/** Keeps dishes that contain every search word and have the chosen kind ('' means any). */
export function filterMenu({ dietJuices, groups }: Menu, query: string, kind: DishKind) {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const matches = (text: string, dishKind: DishKind) => {
    const normalized = normalize(text)
    return (!kind || dishKind === kind) && words.every((word) => normalized.includes(word))
  }

  const juices: DietJuice[] = dietJuices.filter(({ name, nameKn }) =>
    matches(`Diet juices ${name} ${nameKn}`, 'veg'),
  )
  const shown = groups
    .map((group) => ({
      ...group,
      columns: group.columns
        .map((cards) =>
          cards
            .map((card) => ({
              ...card,
              items: card.items.filter((item) =>
                matches(`${card.title} ${item.name} ${item.description}`, item.kind),
              ),
            }))
            .filter((card) => card.items.length),
        )
        .filter((cards) => cards.length),
    }))
    .filter((group) => group.columns.length)

  const count = shown
    .flatMap((group) => group.columns.flat())
    .reduce((total, card) => total + card.items.length, juices.length)
  return { active: Boolean(words.length || kind), dietJuices: juices, groups: shown, count }
}
