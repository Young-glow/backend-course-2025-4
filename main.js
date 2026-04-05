const http = require('http');
const fs = require('fs');
const { program } = require('commander');

program
  .requiredOption('-i, --input <path>')
  .requiredOption('-h, --host <address>')
  .requiredOption('-p, --port <number>');

program.parse(process.argv);

const options = program.opts();

if (!fs.existsSync(options.input)) {
  console.error('Cannot find input file');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Server is running');
});

server.listen(options.port, options.host, () => {
  console.log(`Server is running at http://${options.host}:${options.port}/`);
});