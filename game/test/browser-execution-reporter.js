const fs = require('node:fs');

// Record only execution identities and outcomes. Playwright's other reporters keep the diagnostics.
class BrowserExecutionReporter {
  constructor({ file }) {
    this.file = file;
  }

  write(event) {
    fs.appendFileSync(this.file, JSON.stringify(event) + '\n');
  }

  onBegin(config, suite) {
    const cases = suite.allTests();
    const projects = [...new Set(cases.map(test => test.parent.project()?.name))];
    const retries = Math.max(...config.projects.map(project => project.retries));
    this.write({ type: 'begin', ids: cases.map(test => test.id), projects, retries });
  }

  onTestEnd(test, result) {
    this.write({ type: 'test', id: test.id, status: result.status, retry: result.retry, durationMs: result.duration });
  }

  onError() {
    this.write({ type: 'error' });
  }

  onEnd({ status }) {
    this.write({ type: 'end', status });
  }
}

module.exports = BrowserExecutionReporter;
