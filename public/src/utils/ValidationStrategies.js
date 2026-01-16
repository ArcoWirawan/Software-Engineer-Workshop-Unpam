const ValidationStrategies = {
    required: (value) => value !== null && value !== undefined && value.toString().trim() !== '',
    email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    minLength: (value, min) => value && value.length >= min,
    isValidPriority: (value) => ['low', 'medium', 'high'].includes(value)
};

class Validator {
    constructor() { this.errors = []; }
    validate(value, rule, message, args = null) {
        const strategy = ValidationStrategies[rule];
        if (!strategy) return false;
        const isValid = args !== null ? strategy(value, args) : strategy(value);
        if (!isValid) this.errors.push(message);
        return isValid;
    }
    isValid() { return this.errors.length === 0; }
    getErrors() { return this.errors; }
    clear() { this.errors = []; }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ValidationStrategies, Validator };
} else {
    window.ValidationStrategies = ValidationStrategies;
    window.Validator = Validator;
}