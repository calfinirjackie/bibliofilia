import '@testing-library/jest-dom'

// jsdom doesn't implement scrollIntoView; stub it to avoid __test__ errors
if (typeof window !== 'undefined' && typeof window.HTMLElement !== 'undefined') {
  // eslint-disable-next-line no-extend-native
  window.HTMLElement.prototype.scrollIntoView = window.HTMLElement.prototype.scrollIntoView || function() {}
}
