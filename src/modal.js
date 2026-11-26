export default class Modal {
    constructor() {
        this.root = document.getElementById('fullscreen-modal')
        this.title = this.root.querySelector('.modal-title')
        this.form = this.root.querySelector('.modal-form')
        this.result = this.root.querySelector('.modal-result')

        this.root.querySelector('.modal-close-button')
            .addEventListener('click', () => this.close())
    }

    openModal(name) {
        const tariff = this.tariffs[name]
        if (!tariff) return

        this.title.textContent = tariff.title
        this.buildForm(tariff)
        this.result.textContent = ''
        this.root.classList.add('is-open')
    }

    close() {
        this.root.classList.remove('is-open')
    }

    buildForm(tariff) {
        this.form.innerHTML = ''

        for (const [key, coefficient] of Object.entries(tariff.coefficients)) {
            const label = document.createElement('label')
            label.textContent = coefficient.title

            const select = document.createElement('select')
            select.name = key

            for (const [optionKey, option] of Object.entries(coefficient.values)) {
                const optionEl = document.createElement('option')
                optionEl.value = optionKey
                optionEl.textContent = option.title
                select.appendChild(optionEl)
            }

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
        let premium = tariff.baseRate

        for (const [key, coefficient] of Object.entries(tariff.coefficients)) {
            premium *= coefficient.values[formData.get(key)].value
        }

        this.result.textContent = `Стоимость полиса: ${premium.toFixed(2)} ₽`
    }
}