const { Command } = require('commander');
const http = require('http');
const fs = require('fs').promises;
const { XMLBuilder } = require('fast-xml-parser');

const program = new Command();

program
  .configureOutput({
    writeOut: (str) => process.stdout.write(str),
    writeErr: (str) => {
      if (str.includes('required option') || str.includes('missing mandatory')) {
        return;
      }
      process.stderr.write(str);
    },
  })
  .exitOverride();

program
  .requiredOption('-i, --input <path>', 'input file path')
  .requiredOption('-h, --host <address>', 'server host')
  .requiredOption('-p, --port <number>', 'server port');

try {
  program.parse(process.argv);
} catch (err) {
  console.error("Please, specify mandatory parameters");
  process.exit(1);
}

const options = program.opts();

const server = http.createServer(async (req, res) => {
  try {
    const rawData = await fs.readFile(options.input, 'utf8');
    const data = JSON.parse(rawData);
    
    const url = new URL(req.url, `http://${options.host}:${options.port}`);
    const showCylinders = url.searchParams.get('cylinders') === 'true';
    const maxMpg = url.searchParams.get('max_mpg');

    let filtered = Array.isArray(data) ? data : [];
    if (maxMpg) {
      const limit = parseFloat(maxMpg);
      filtered = filtered.filter(car => car.mpg < limit);
    }

    const carElements = filtered.map(car => {
      const obj = {
        model: car.model,
        mpg: car.mpg
      };
      if (showCylinders) obj.cyl = car.cyl;
      return obj;
    });

    const builder = new XMLBuilder({ 
      format: true,
      ignoreAttributes: false,
      suppressEmptyNode: true
    });
    
    const xml = builder.build({ 
      cars_list: {
        car: carElements
      }
    });

    res.writeHead(200, { 'Content-Type': 'application/xml' });
    res.end('<?xml version="1.0" encoding="UTF-8"?>\n' + xml);
  } catch (err) {
    if (err.code === 'ENOENT') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Cannot find input file');
    } else {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
    }
  }
});

server.listen(options.port, options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}/`);
});