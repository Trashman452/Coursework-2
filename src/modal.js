export default class Modal {
    constructor() {
        this.root = document.getElementById('fullscreen-modal')
        this.section = document.querySelector('.insurance-type-window')
        this.content = this.root.querySelector('.modal-content')
        this.title = this.root.querySelector('.modal-title')
        this.form = this.root.querySelector('.modal-form')
        this.result = this.root.querySelector('.modal-result')
        this.sourceCard = null

        this.root.querySelector('.modal-close-button')
            .addEventListener('click', () => this.close())

        this.root.addEventListener('click', (event) => {
            if (event.target === this.root) this.close()
        })

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') this.close()
        })
    }

    openModal(name, cardEl) {
        const tariff = this.tariffs[name]
        if (!tariff) return

        this.title.textContent = tariff.title
        this.buildForm(tariff)
        this.result.textContent = ''
        this.sourceCard = cardEl

        this.root.classList.add('is-open')
        this.root.setAttribute('aria-hidden', 'false')
        this.animateFromCard(cardEl)
    }

    animateFromCard(cardEl) {
        const sectionRect = this.section.getBoundingClientRect()
        const cardRect = cardEl.getBoundingClientRect()

        Object.assign(this.content.style, {
            top: `${cardRect.top - sectionRect.top}px`,
            left: `${cardRect.left - sectionRect.left}px`,
            width: `${cardRect.width}px`,
            height: `${cardRect.height}px`,
            transition: 'none'
        })

        this.content.offsetHeight

        this.content.style.transition = ''
        for (const prop of ['top', 'left', 'width', 'height']) {
            this.content.style.removeProperty(prop)
        }
    }

    close() {
        if (!this.root.classList.contains('is-open')) return

        if (this.sourceCard) {
            this.animateToCard(this.sourceCard)
        }

        this.root.classList.remove('is-open')
        this.root.setAttribute('aria-hidden', 'true')
    }

    animateToCard(cardEl) {
        const sectionRect = this.section.getBoundingClientRect()
        const cardRect = cardEl.getBoundingClientRect()

        Object.assign(this.content.style, {
            top: `${cardRect.top - sectionRect.top}px`,
            left: `${cardRect.left - sectionRect.left}px`,
            width: `${cardRect.width}px`,
            height: `${cardRect.height}px`
        })

        const content = this.content
        setTimeout(() => {
            for (const prop of ['top', 'left', 'width', 'height']) {
                content.style.removeProperty(prop)
            }
        }, 400)
    }

    buildForm(tariff) {
        this.form.innerHTML = ''

        for (const [key, coefficient] of Object.entries(tariff.coefficients)) {
            if (!Array.isArray(coefficient.values)) continue

            const label = document.createElement('label')
            label.textContent = coefficient.description ?? key

            const select = document.createElement('select')
            select.name = key

            coefficient.values.forEach((option, i) => {
                const optionEl = document.createElement('option')
                optionEl.value = i
                optionEl.textContent = option.label ?? option.value ?? i
                select.appendChild(optionEl)
            })

            label.appendChild(select)
            this.form.appendChild(label)
        }

        const submit = document.createElement('button')
        submit.type = 'submit'
        submit.textContent = 'Рассчитать'
        this.form.appendChild(submit)

        this.form.addEventListener('submit', (event) => {
            event.preventDefault()
            this.calculate(tariff)
        })
    }

    calculate(tariff) {
        const formData = new FormData(this.form)
        let premium = tariff.baseRate?.default ?? tariff.baseRate ?? 0

        for (const [key, coefficient] of Object.entries(tariff.coefficients)) {
            if (!Array.isArray(coefficient.values)) continue
            const option = coefficient.values[Number(formData.get(key))]
            premium *= option.coef ?? 1
        }

        this.result.textContent = `Стоимость полиса: ${premium.toFixed(2)} ₽`
    }
}