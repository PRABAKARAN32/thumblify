import '@testing-library/jest-dom';

class MockIntersectionObserver {
	observe() {}
	unobserve() {}
	disconnect() {}
	takeRecords() {
		return [];
	}
}

Object.defineProperty(globalThis, 'IntersectionObserver', {
	writable: true,
	value: MockIntersectionObserver,
});
