const soap = require('soap');
const wsdl = 'http://localhost:8000/cbr?wsdl';

soap.createClient(wsdl, (err, client) => {
    if (err) return console.log('У нас проблемы: ', err);

    client.getValutes({}, (err, result) => {
        if (err) return console.log('getValutes, ошибка: ', err.message);
        console.log('getValutes: ', JSON.parse(result.result));
    });

    client.getValute({ code: 'R01235', dateFrom: '01.12.2026', dateTo: '11.12.2026' }, (err, result) => {
        if (err) return console.log('getValute, ошибка: ', err.message);
        console.log('getValute: ', JSON.parse(result.result));
    });
});