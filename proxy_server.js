const http = require('http');
const soap = require('soap');

const cbrWsdl = 'https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx?WSDL';

// Создаём клиент ЦБ, запуускаем
soap.createClient(cbrWsdl, (err, cbr) => {
    if (err) return console.log('Не удалось подключиться к ЦБ: ', err);

    // Описание веб-службы
    const proxyService = {
        CbrProxyService: {
            CbrProxyPort: {
                getValutes: function(args, callback) {
                    cbr.GetCursOnDateXML({ On_date: new Date().toISOString() }, (err, curs) => {
                        if (err) { console.log(err); return callback({ result: '[]' }); }
                        cbr.EnumValutesXML({ Seld: false }, (err, names) => {
                            if (err) { console.log(err); return callback({ result: '[]' }); }
                            const rates = curs.GetCursOnDateXMLResult.ValuteData.ValuteCursOnDate;
                            const dict = names.EnumValutesXMLResult.ValuteData.EnumValutes;
                            const valutes = rates.map(rate => {
                                const item = dict.find(v => v.VcharCode && v.VcharCode.trim() === rate.VchCode.trim());
                                return {
                                    code: item ? item.Vcode.trim() : rate.VchCode.trim(),
                                    name: rate.Vname.trim(),
                                    value: +rate.Vcurs.replace(',', '.')
                                };
                            });
                            callback({ result: JSON.stringify(valutes) });
                        });
                    });
                },
                // getValute
                getValute: function(args, callback) {
                    const f = args.dateFrom.split('.');
                    const t = args.dateTo.split('.');
                    const from = f[2] + '-' + f[1] + '-' + f[0];
                    const to = t[2] + '-' + t[1] + '-' + t[0];
                    cbr.GetCursDynamicXML({ FromDate: from, ToDate: to, ValutaCode: args.code }, (err, res) => {
                        if (err) { console.log(err); return callback({ result: '[]' }); }
                        let rates = res.GetCursDynamicXMLResult.ValuteData.ValuteCursDynamic;
                        if (!rates) rates = [];
                        if (!rates.map) rates = [rates];  
                        const dynamic = rates.map(rate => {
                            const d = rate.CursDate.substring(0, 10).split('-');
                            return {
                                date: d[2] + '.' + d[1] + '.' + d[0],
                                value: +rate.Vcurs.replace(',', '.')
                            };
                        });
                        callback({ result: JSON.stringify(dynamic) });
                    });
                }
            }
        }
    };

    // Загрузка WSDL
    const wsdl = require('fs').readFileSync('cbr_proxy.wsdl', 'utf8');
    // Создание SOAP-сервера
    const server = http.createServer((request, response) =>
        response.end('404: Not Found'));
    server.listen(8000);
    soap.listen(server, '/cbr', proxyService, wsdl, () =>
        console.log('Сервер запущен'));
});