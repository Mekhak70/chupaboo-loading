// Translations of the existing Armenian FAQ entries. Native admin translations take priority.
const translations: Record<string, Record<string, [string, string]>> = {
  "Երևանի ներսում առաքումն անվճա՞ր է": {
    en: ["Is delivery within Yerevan free?", "Yes, for orders over 20,000 AMD, delivery is free in Yerevan and nearby areas."],
    ru: ["Доставка по Еревану бесплатная?", "Да, при заказе на сумму свыше 20 000 драмов доставка по Еревану и ближайшим районам бесплатная."],
    pl: ["Czy dostawa na terenie Erywania jest bezpłatna?", "Tak, przy zamówieniach powyżej 20 000 AMD dostawa w Erywaniu i pobliskich okolicach jest bezpłatna."],
  },
  "Քանի՞ օր շուտ պետք է պատվիրեմ տորթը": {
    en: ["How far in advance should I order a cake?", "At least one day ahead. For large orders or complex designs, please order 2–3 days in advance."],
    ru: ["За сколько дней нужно заказать торт?", "Минимум за один день. Для больших заказов или сложного оформления — за 2–3 дня."],
    pl: ["Z jakim wyprzedzeniem zamówić tort?", "Co najmniej dzień wcześniej. Większe zamówienia lub złożone dekoracje prosimy zamawiać z wyprzedzeniem 2–3 dni."],
  },
  "Ինչպե՞ս կարող ենք համագործակցել ձեզ հետ": {
    en: ["How can we collaborate with you?", "Message our page or send us an email, and our team will contact you to discuss the details."],
    ru: ["Как можно с вами сотрудничать?", "Напишите нам в соцсетях или по электронной почте, и наша команда свяжется с вами для обсуждения деталей."],
    pl: ["Jak możemy nawiązać współpracę?", "Napisz do nas w mediach społecznościowych lub wyślij e-mail, a nasz zespół skontaktuje się z Tobą, aby omówić szczegóły."],
  },
  "Կարո՞ղ ենք առաջարկել մեր դիզայնը": {
    en: ["Can we suggest our own design?", "Yes! Send us a photo or description, and we will make the cake in your chosen design."],
    ru: ["Можно предложить свой дизайн?", "Да! Пришлите фотографию или описание, и мы приготовим торт с выбранным вами оформлением."],
    pl: ["Czy możemy zaproponować własny projekt?", "Tak! Prześlij zdjęcie lub opis, a przygotujemy tort według Twojego pomysłu."],
  },
  "Միայն շների և կատուների համա՞ր են տորթերը": {
    en: ["Are the cakes only for dogs and cats?", "No, we make cakes for all animals. Tell us which animal it is for, and we will suggest a suitable recipe."],
    ru: ["Торты только для собак и кошек?", "Нет, мы готовим торты для всех животных. Укажите, для какого питомца нужен торт, и мы предложим подходящий рецепт."],
    pl: ["Czy torty są tylko dla psów i kotów?", "Nie, przygotowujemy torty dla wszystkich zwierząt. Powiedz nam, dla jakiego zwierzaka ma być tort, a zaproponujemy odpowiedni przepis."],
  },
};

export function translateHomepageFaq<T extends {title: string; answer: string}>(faq: T, language: string): T | null {
  const translated = translations[faq.title.trim()]?.[language];
  return translated ? {...faq, title: translated[0], answer: translated[1]} : null;
}
