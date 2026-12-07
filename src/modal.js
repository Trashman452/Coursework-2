import Calculate from './calc.js'

export default class Modal {
    constructor() {
        this.root = document.getElementById('fullscreen-modal')
        this.content = this.root.querySelector('.modal-content')
        this.title = this.root.querySelector('.modal-title')
        this.form = this.root.querySelector('.modal-form')
        this.result = this.root.querySelector('.modal-result')
        this.sourceCard = null
        this.currentTariff = null
        this.closeTimer = null

        this.root.querySelector('.modal-close-button')
            .addEventListener('click', () => this.close())

        this.root.addEventListener('click', (event) => {
            if (event.target === this.root) this.close()
        })

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') this.close()
        })

        this.form.addEventListener('submit', (event) => {
            event.preventDefault()
            const t = this.tariffs?.[this.currentTariff]
            if (t) this.calculate(t)
        })
    }

    formatNumberInput(input, decimals = 0) {
        const cursorPosition = input.selectionStart
        const oldValue = input.value

        let cleanValue = input.value.replace(/[^0-9.,]/g, '')

        if (!cleanValue || /^[.,]*$/.test(cleanValue)) {
            input.value = ''
            return
        }

        const hasDot = cleanValue.includes('.')
        const hasComma = cleanValue.includes(',')
        const sep = hasDot && hasComma ? '.' : (hasComma ? ',' : '.')

        const parts = cleanValue.split(sep)
        const integerPart = parts[0].replace(/[^\d]/g, '')
        let fractionalPart = parts.length > 1 ? parts.slice(1).join('') : ''

        if (decimals === 0) {
            fractionalPart = ''
        } else if (fractionalPart.length > decimals) {
            fractionalPart = fractionalPart.substring(0, decimals)
        }

        const number = parseFloat(integerPart + (fractionalPart ? '.' + fractionalPart : ''))
        if (!Number.isFinite(number)) {
            input.value = cleanValue
            return
        }

        const formattedValue = number.toLocaleString('ru-RU', {
            minimumFractionDigits: 0,
            maximumFractionDigits: decimals
        })

        if (formattedValue !== oldValue) {
            input.value = formattedValue
            requestAnimationFrame(() => {
                const diff = input.value.length - oldValue.length
                const pos = Math.max(0, cursorPosition + diff)
                input.setSelectionRange(pos, pos)
            })
        }
    }

    openModal(name, cardEl) {
        const tariff = this.tariffs?.[name]
        if (!tariff) return

        if (this.closeTimer) {
            clearTimeout(this.closeTimer)
            this.closeTimer = null
        }

        this.currentTariff = name
        this.title.textContent = tariff.title
        this.buildForm(tariff)
        this.result.textContent = ''
        this.sourceCard = cardEl

        this.root.classList.add('is-open')
        this.root.setAttribute('aria-hidden', 'false')
        this.animateFromCard(cardEl)
        this.content.querySelector('.modal-form select, .modal-form input')?.focus()
    }

    getCardTransform(cardEl) {
        const cardRect = cardEl.getBoundingClientRect()
        const panelRect = this.content.getBoundingClientRect()

        const sx = cardRect.width / panelRect.width
        const sy = cardRect.height / panelRect.height
        const dx = cardRect.left - panelRect.left
        const dy = cardRect.top - panelRect.top

        return `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`
    }

    animateFromCard(cardEl) {
        this.content.style.transition = 'none'
        this.content.style.transform = this.getCardTransform(cardEl)

        void this.content.offsetWidth

        this.content.style.transition = ''
        this.content.style.transform = ''
    }

    close() {
        if (!this.root.classList.contains('is-open')) return

        if (this.sourceCard) {
            this.content.style.transform = this.getCardTransform(this.sourceCard)
        }

        this.root.classList.remove('is-open')
        this.root.setAttribute('aria-hidden', 'true')

        this.closeTimer = setTimeout(() => {
            this.content.style.transform = ''
            this.closeTimer = null
        }, 400)

        this.sourceCard?.focus()
    }

    buildKvs(coefficient) {
        const label = document.createElement('label')
        label.textContent = coefficient.description ?? 'Возраст и стаж водителя'

        const ageSelect = document.createElement('select')
        ageSelect.name = 'driverAge'
        coefficient.ages.forEach(([min, max], i) => {
            const opt = document.createElement('option')
            opt.value = i
            opt.textContent = `${min}–${max} лет`
            ageSelect.appendChild(opt)
        })

        const expSelect = document.createElement('select')
        expSelect.name = 'experience'
        coefficient.experience.forEach((years, i) => {
            const opt = document.createElement('option')
            opt.value = i
            opt.textContent = years === 0 ? 'Стаж менее года' : `Стаж от ${years} лет`
            expSelect.appendChild(opt)
        })

        this.experienceList = coefficient.experience
        this.experienceSelect = expSelect
        expSelect.addEventListener('change', () => this.updateKbmOptions())

        label.appendChild(ageSelect)
        label.appendChild(expSelect)
        this.form.appendChild(label)
    }

    updateKbmOptions() {
        if (!this.kbmSelect || !this.kbmOptions) return

        const expIdx = Number(this.experienceSelect?.value ?? 0)
        const allowedYears = this.experienceList?.[expIdx] ?? 0

        const previous = this.kbmSelect.value

        this.kbmSelect.innerHTML = ''
        this.kbmOptions.forEach((option, i) => {
            if (option.noAccidentYears > allowedYears) return
            const opt = document.createElement('option')
            opt.value = i
            opt.textContent = option.label
            this.kbmSelect.appendChild(opt)
        })

        if ([...this.kbmSelect.options].some(o => o.value === previous)) {
            this.kbmSelect.value = previous
        }
    }

    buildCheckboxGroup(items, prefix, checked, title) {
        if (!items.length) return
        const heading = document.createElement('p')
        heading.className = 'modal-group-title'
        heading.textContent = title ?? ''
        this.form.appendChild(heading)
        const wrapper = document.createElement('div')
        wrapper.className = 'modal-checkbox-group'

        for (const item of items) {
            const label = document.createElement('label')
            label.className = 'modal-checkbox'

            const box = document.createElement('input')
            box.type = 'checkbox'
            box.name = `${prefix}_${item.value}`
            box.checked = checked
            if (item.share != null) box.dataset.share = item.share
            if (item.priceShare != null) box.dataset.share = item.priceShare
            if (item.price != null) box.dataset.price = item.price

            label.appendChild(box)
            label.append(item.label)
            wrapper.appendChild(label)
        }
        this.form.appendChild(wrapper)
    }

    buildForm(tariff) {
        this.form.innerHTML = ''
        this.kbmSelect = null
        this.kbmOptions = null
        this.experienceSelect = null
        this.experienceList = null

        for (const [key, coefficient] of Object.entries(tariff.coefficients ?? {})) {
            if (coefficient.matrix) {
                this.buildKvs(coefficient)
                continue
            }

            const options = Array.isArray(coefficient) ? coefficient : coefficient.values
            if (!Array.isArray(options)) continue

            if (options[0]?.share != null) continue

            const label = document.createElement('label')

            if (options[0]?.class != null && options.every(o => o.noAccidentYears != null)) {
                this.kbmOptions = options
                this.kbmSelect = document.createElement('select')
                this.kbmSelect.name = key
                label.textContent = coefficient.description ?? key
                this.updateKbmOptions()
                label.appendChild(this.kbmSelect)
                this.form.appendChild(label)
                continue
            }

            label.textContent = (Array.isArray(coefficient) ? null : coefficient.description) ?? key

            const select = document.createElement('select')
            select.name = key

            options.forEach((option, i) => {
                const optionEl = document.createElement('option')
                optionEl.value = i
                optionEl.textContent = option.label ??
                    (option.min != null || option.max != null
                        ? `${option.min ?? 0}–${option.max ?? '∞'}`
                        : `Вариант ${i + 1}`)
                select.appendChild(optionEl)
            })

            label.appendChild(select)
            this.form.appendChild(label)
        }

        const fields = {
            multiplicative_rate: [['carPrice', 'Стоимость автомобиля, ₽', 1000000, 0]],
            perDay: [['days', 'Длительность поездки, дней', 10, 0]],
            percent_of_sum: [['sum', 'Страховая сумма, ₽', 5000000, 0]],
            annual_percent_of_sum: [['sum', 'Сумма кредита, ₽', 6000000, 0]],
            perYearPerPerson: [['persons', 'Количество застрахованных, чел.', 1, 0]],
            riskBased: [['sum', 'Страховая сумма, ₽', 1000000, 0]],
            savings: [['targetSum', 'Целевая сумма накоплений, ₽', 1000000, 0],
            ['years', 'Срок накопления, лет', 10, 0]]
        }

        for (const [fieldName, caption, def, decimals] of (fields[tariff.formula] ?? [])) {
            const label = document.createElement('label')
            label.textContent = caption

            const input = document.createElement('input')
            input.type = 'text'
            input.name = fieldName
            input.value = def.toLocaleString('ru-RU')
            input.inputMode = 'decimal'
            input.addEventListener('input', () => this.formatNumberInput(input, decimals))
            label.appendChild(input)
            this.form.appendChild(label)
        }

        const shareItems = [
            ...(tariff.risks ?? []),
            ...(tariff.coefficients?.programs?.values ?? [])
        ]
        const shareTitle = tariff.coefficients?.programs ? 'Программы обслуживания' : 'Включённые риски'
        this.buildCheckboxGroup(shareItems, 'risk', true, shareTitle)
        this.buildCheckboxGroup(tariff.options ?? [], 'option', false, 'Дополнительные опции')

        const submit = document.createElement('button')
        submit.type = 'submit'
        submit.textContent = 'Рассчитать'
        this.form.appendChild(submit)
    }

    calculate(tariff) {
        const outcome = Calculate.run(tariff, this.form)

        if (outcome.error) {
            this.result.textContent = outcome.error
            return
        }

        this.result.textContent = outcome.text
    }
}
