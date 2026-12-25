import { describe, expect, it } from 'vitest'
import { transliterateUkrainian } from '../transliterate.js'

describe('transliterateUkrainian — KMU Resolution No. 55 (27 January 2010)', () => {
  it.each([
    // Official place and personal name examples from KMU Resolution No. 55
    ['Алушта', 'Alushta'],
    ['Андрій', 'Andrii'],
    ['Борщагівка', 'Borshchahivka'],
    ['Борисенко', 'Borysenko'],
    ['Вінниця', 'Vinnytsia'],
    ['Володимир', 'Volodymyr'],
    ['Гадяч', 'Hadiach'],
    ['Богдан', 'Bohdan'],
    ['Ґалаґан', 'Galagan'],
    ['Ґорґани', 'Gorgany'],
    ['Донецьк', 'Donetsk'],
    ['Дмитро', 'Dmytro'],
    ['Рівне', 'Rivne'],
    ['Олег', 'Oleh'],
    ['Есмань', 'Esman'],
    // Word-initial vs medial Є, Ї, Й, Ю, Я
    ['Єнакієве', 'Yenakiieve'],
    ['Гаєвич', 'Haievych'],
    ['Короп’є', 'Koropie'],
    ['Житомир', 'Zhytomyr'],
    ['Жанна', 'Zhanna'],
    ['Жежелів', 'Zhezheliv'],
    ['Закарпаття', 'Zakarpattia'],
    ['Казимирчук', 'Kazymyrchuk'],
    ['Медвин', 'Medvyn'],
    ['Михайленко', 'Mykhailenko'],
    ['Іванків', 'Ivankiv'],
    ['Іващенко', 'Ivashchenko'],
    ['Їжакевич', 'Yizhakevych'],
    ['Кадиївка', 'Kadyivka'],
    ['Мар’їне', 'Marine'],
    ['Йосипівка', 'Yosypivka'],
    ['Стрий', 'Stryi'],
    ['Олексій', 'Oleksii'],
    ['Київ', 'Kyiv'],
    ['Коваленко', 'Kovalenko'],
    ['Лебедин', 'Lebedyn'],
    ['Леонід', 'Leonid'],
    ['Миколаїв', 'Mykolaiv'],
    ['Маринич', 'Marynych'],
    ['Ніжин', 'Nizhyn'],
    ['Наталія', 'Nataliia'],
    ['Одеса', 'Odesa'],
    ['Онищенко', 'Onyshchenko'],
    ['Полтава', 'Poltava'],
    ['Петро', 'Petro'],
    ['Решетилівка', 'Reshetylivka'],
    ['Рибчинський', 'Rybchynskyi'],
    ['Суми', 'Sumy'],
    ['Соломія', 'Solomiia'],
    ['Тернопіль', 'Ternopil'],
    ['Троць', 'Trots'],
    ['Ужгород', 'Uzhhorod'],
    ['Уляна', 'Uliana'],
    ['Фастів', 'Fastiv'],
    ['Філіпчук', 'Filipchuk'],
    ['Харків', 'Kharkiv'],
    ['Христина', 'Khrystyna'],
    ['Біла Церква', 'Bila Tserkva'],
    ['Стеценко', 'Stetsenko'],
    ['Чернівці', 'Chernivtsi'],
    ['Шевченко', 'Shevchenko'],
    ['Шостка', 'Shostka'],
    ['Кишеньки', 'Kyshenky'],
    ['Щербухи', 'Shcherbukhy'],
    ['Гоща', 'Hoshcha'],
    ['Гаращенко', 'Harashchenko'],
    ['Юрій', 'Yurii'],
    ['Корюківка', 'Koriukivka'],
    ['Яготин', 'Yahotyn'],
    ['Ярошенко', 'Yaroshenko'],
    ['Костянтин', 'Kostiantyn'],
    ['Знам’янка', 'Znamianka'],
    ['Феодосія', 'Feodosiia'],
  ])('transliterates %s -> %s', (input, expected) => {
    expect(transliterateUkrainian(input)).toBe(expected)
  })

  it('applies the "зг" -> "zgh" rule in all letter cases', () => {
    expect(transliterateUkrainian('Згорани')).toBe('Zghorany')
    expect(transliterateUkrainian('Згурський')).toBe('Zghurskyi')
    expect(transliterateUkrainian('Розгон')).toBe('Rozghon')
    expect(transliterateUkrainian('згорани')).toBe('zghorany')
    expect(transliterateUkrainian('ЗГОРАНИ')).toBe('ZGHORANY')
  })

  it('omits all Ukrainian apostrophe variants without treating the next letter as word-initial', () => {
    expect(transliterateUkrainian("Знам'янка")).toBe('Znamianka')
    expect(transliterateUkrainian('Знам’янка')).toBe('Znamianka')
    expect(transliterateUkrainian('Знамʼянка')).toBe('Znamianka')
    expect(transliterateUkrainian('В’ячеслав')).toBe('Viacheslav')
    expect(transliterateUkrainian("Дем'ян")).toBe('Demian')
    expect(transliterateUkrainian('Марʼїне')).toBe('Marine')
    expect(transliterateUkrainian('Солов’йов')).toBe('Soloviov')
  })

  it('handles hyphenated names, ALL-CAPS words, decomposed Unicode, and non-Ukrainian text', () => {
    expect(transliterateUkrainian('Квітка-Основ’яненко')).toBe('Kvitka-Osnovianenko')
    expect(transliterateUkrainian('Юрій-Євген')).toBe('Yurii-Yevhen')
    expect(transliterateUkrainian('ШЕВЧЕНКО ТАРАС')).toBe('SHEVCHENKO TARAS')
    expect(transliterateUkrainian('ЩЕРБУХИ')).toBe('SHCHERBUKHY')
    expect(transliterateUkrainian('Я. Шевченко')).toBe('Ya. Shevchenko')
    expect(transliterateUkrainian('Киі\u0308в')).toBe('Kyiv')
    expect(transliterateUkrainian('')).toBe('')
    expect(transliterateUkrainian('Kyiv 2026!')).toBe('Kyiv 2026!')
  })
})

describe('transliterateUkrainian — marks and quotes', () => {
  it('drops stress marks and invisible characters without starting a new word', () => {
    expect(transliterateUkrainian('Марі\u0301я')).toBe('Mariia')
    expect(transliterateUkrainian('Киі\u0308\u0301в')).toBe('Kyiv')
    expect(transliterateUkrainian('Зна\u00ADм’я\u00ADнка')).toBe('Znamianka')
    expect(transliterateUkrainian('Анто\u200Bнія')).toBe('Antoniia')
  })

  it('leaves other letters and quotation marks alone', () => {
    expect(transliterateUkrainian('Café ‘Яна’')).toBe('Café ‘Yana’')
    expect(transliterateUkrainian('«Їжа»')).toBe('«Yizha»')
  })
})
