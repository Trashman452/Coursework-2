export default class Calculate {
    static toNumber(formData, fieldName, fallback = 0) {
        const raw = String(formData.get(fieldName) ?? '')
            .replace(/\s/g, '')
            .replace(/,/g, '.')
        const value = parseFloat(raw)
        return Number.isFinite(value) ? value : fallback
    }

    static basePremium(tariff, formData) {
        switch (tariff.formula) {
            case 'multiplicative':
                return tariff.baseRate.default
            case 'multiplicative_rate':
                return (tariff.baseRatePercent / 100) * this.toNumber(formData, 'carPrice')
            case 'perDay':
                return tariff.baseRatePerDay * this.toNumber(formData, 'days')
            case 'percent_of_sum':
            case 'annual_percent_of_sum':
            case 'riskBased':
                return (tariff.baseRatePercent / 100) * this.toNumber(formData, 'sum')
            case 'perYearPerPerson':
                return tariff.baseRatePerYear * this.toNumber(formData, 'persons')
            case 'savings': {
                const rate = tariff.investmentRate
                const targetSum = this.toNumber(formData, 'targetSum')
                const years = this.toNumber(formData, 'years', 1)
                return targetSum * rate / ((1 + rate) ** years - 1)
            }
            default:
                return 0
        }
    }

    static applyCoefficients(premium, tariff, formData) {
        for (const coefficient of Object.values(tariff.coefficients ?? {})) {
            if (coefficient?.matrix) {
                const ageIdx = Number(formData.get('driverAge'))
                const expIdx = Number(formData.get('experience'))
                const kvs = coefficient.matrix[ageIdx]?.[expIdx]

                if (kvs == null) return null

                premium *= kvs
                continue
            }

            const options = Array.isArray(coefficient) ? coefficient : coefficient.values
            if (!Array.isArray(options)) continue

            if (options[0]?.share != null) continue

            const selectedIndex = Number(formData.get(options.key ?? ''))
            if (!Number.isFinite(selectedIndex)) continue

            const option = options[selectedIndex]
            premium *= option?.coef ?? 1
        }
        return premium
    }

    static applyCheckboxes(premium, form) {
        let sharesSum = 0
        let extras = 0

        form.querySelectorAll('input[type="checkbox"]').forEach(box => {
            if (!box.checked) return
            if (box.dataset.share) sharesSum += Number(box.dataset.share)
            if (box.dataset.price) extras += Number(box.dataset.price)
        })

        if (form.querySelector('input[data-share]')) {
            premium *= sharesSum
        }
        return premium + extras
    }

    static format(premium) {
        return premium.toLocaleString('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
            style: 'currency',
            currency: 'RUB',
            currencyDisplay: 'symbol'
        })
    }

    static run(tariff, form) {
        const formData = new FormData(form)

        let premium = this.basePremium(tariff, formData)

        const withCoefficients = this.applyCoefficients(premium, tariff, formData)
        if (withCoefficients == null) {
            return { error: 'Такое сочетание возраста и стажа не допускается для полиса' }
        }

        premium = this.applyCheckboxes(withCoefficients, form)

        const label = tariff.formula === 'savings' ? 'Годовой взнос' : 'Стоимость полиса'
        return { premium, text: `${label}: ${this.format(premium)}` }
    }
}
