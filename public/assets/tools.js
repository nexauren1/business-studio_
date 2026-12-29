function value(form,name){return Number(form.elements[name].value)||0;}
function fmt(value){return Number(value).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
function positive(value){return Number.isFinite(value)&&value>=0;}
const resultLocale = String(document.documentElement.lang || "en").toLowerCase().startsWith("zh") ? "zh" : String(document.documentElement.lang || "en").slice(0,2).toLowerCase();
const resultTranslations = {"pt":{"Check contribution inputs":"Verifique os dados da contribuição","Selling price must be greater than zero, and variable cost must be lower than the selling price.":"O preço de venda tem de ser superior a zero e o custo variável tem de ser inferior ao preço de venda.","Contribution per unit":"Contribuição por unidade","Contribution margin: ":"Margem de contribuição: ","Break-even volume: ":"Volume de equilíbrio: ","No fixed cost entered":"Não foram introduzidos custos fixos","Check day values":"Verifique os valores em dias","Inventory days: ":"Dias de inventário: ","Receivable days: ":"Dias de recebimento: ","Payable days: ":"Dias de pagamento: ","Cash conversion cycle":"Ciclo de conversão de caixa","Check inventory values":"Verifique os valores do inventário","Inventory value cannot be negative and the annual carrying-cost rate must be from 0% to 100%.":"O valor do inventário não pode ser negativo e a taxa anual de manutenção tem de estar entre 0% e 100%.","Annual inventory carrying cost":"Custo anual de manutenção do inventário","Monthly estimate: ":"Estimativa mensal: ","Rate applied to average inventory value: ":"Taxa aplicada ao valor médio do inventário: ","Check expense and revenue":"Verifique as despesas e a receita","Operating expenses cannot be negative and revenue must be greater than zero.":"As despesas operacionais não podem ser negativas e a receita tem de ser superior a zero.","Operating expense ratio":"Rácio de despesas operacionais","Revenue remaining before other costs: ":"Receita restante antes de outros custos: ","Check receivable figures":"Verifique os valores a receber","Average receivables cannot be negative. Credit sales and period days must be greater than zero.":"As contas médias a receber não podem ser negativas. As vendas a crédito e os dias do período têm de ser superiores a zero.","Days sales outstanding":"Dias de vendas por receber","Credit sales in period: ":"Vendas a crédito no período: ","Period length: ":"Duração do período: ","Check project figures":"Verifique os valores do projecto","Revenue and project costs must be non-negative.":"A receita e os custos do projecto não podem ser negativos.","Estimated project profit":"Lucro estimado do projecto","Total entered project costs: ":"Total dos custos introduzidos no projecto: ","Project margin: ":"Margem do projecto: ","Check scenario assumptions":"Verifique os pressupostos do cenário","Price must be positive; costs and units cannot be negative; payment fees must be below 100%.":"O preço tem de ser positivo; os custos e as unidades não podem ser negativos; as taxas de pagamento têm de ser inferiores a 100%.","Projected monthly profit":"Lucro mensal previsto","Revenue: ":"Receita: ","Contribution after fees: ":"Contribuição após taxas: ","per unit":"por unidade","Break-even: ":"Ponto de equilíbrio: ","Not reached":"Não atingido","Net margin: ":"Margem líquida: ","Check sensitivity inputs":"Verifique os dados de sensibilidade","Fixed and variable costs cannot be negative. Price must exceed variable cost and all sales volumes must be non-negative.":"Os custos fixos e variáveis não podem ser negativos. O preço tem de ser superior ao custo variável e todos os volumes de vendas têm de ser não negativos.","Low volume profit: ":"Lucro no volume baixo: ","Planned volume profit: ":"Lucro no volume previsto: ","High volume profit: ":"Lucro no volume elevado: ","Check cash-flow assumptions":"Verifique os pressupostos do fluxo de caixa","Enter non-negative cash amounts, 1–24 months and a monthly inflow change from above -100% to 100%.":"Introduza valores de caixa não negativos, um período de 1 a 24 meses e uma variação mensal das entradas superior a -100% e até 100%.","Projected ending cash":"Saldo final de caixa previsto","Lowest projected balance: ":"Saldo mínimo previsto: ","Total inflows: ":"Total de entradas: ","Total outflows: ":"Total de saídas: ","Period: ":"Período: ","months":"meses"},"es":{"Check contribution inputs":"Revisa los datos de contribución","Selling price must be greater than zero, and variable cost must be lower than the selling price.":"El precio de venta debe ser mayor que cero y el coste variable debe ser inferior al precio de venta.","Contribution per unit":"Contribución por unidad","Contribution margin: ":"Margen de contribución: ","Break-even volume: ":"Volumen de equilibrio: ","No fixed cost entered":"No se han introducido costes fijos","Check day values":"Revisa los valores en días","Inventory days: ":"Días de inventario: ","Receivable days: ":"Días de cobro: ","Payable days: ":"Días de pago: ","Cash conversion cycle":"Ciclo de conversión de efectivo","Check inventory values":"Revisa los valores del inventario","Inventory value cannot be negative and the annual carrying-cost rate must be from 0% to 100%.":"El valor del inventario no puede ser negativo y la tasa anual de mantenimiento debe estar entre el 0 % y el 100 %.","Annual inventory carrying cost":"Coste anual de mantenimiento del inventario","Monthly estimate: ":"Estimación mensual: ","Rate applied to average inventory value: ":"Tasa aplicada al valor medio del inventario: ","Check expense and revenue":"Revisa los gastos y los ingresos","Operating expenses cannot be negative and revenue must be greater than zero.":"Los gastos operativos no pueden ser negativos y los ingresos deben ser mayores que cero.","Operating expense ratio":"Ratio de gastos operativos","Revenue remaining before other costs: ":"Ingresos restantes antes de otros costes: ","Check receivable figures":"Revisa las cifras por cobrar","Average receivables cannot be negative. Credit sales and period days must be greater than zero.":"Las cuentas por cobrar medias no pueden ser negativas. Las ventas a crédito y los días del periodo deben ser mayores que cero.","Days sales outstanding":"Días de ventas pendientes de cobro","Credit sales in period: ":"Ventas a crédito del periodo: ","Period length: ":"Duración del periodo: ","Check project figures":"Revisa las cifras del proyecto","Revenue and project costs must be non-negative.":"Los ingresos y los costes del proyecto no pueden ser negativos.","Estimated project profit":"Beneficio estimado del proyecto","Total entered project costs: ":"Total de costes introducidos del proyecto: ","Project margin: ":"Margen del proyecto: ","Check scenario assumptions":"Revisa los supuestos del escenario","Price must be positive; costs and units cannot be negative; payment fees must be below 100%.":"El precio debe ser positivo; los costes y las unidades no pueden ser negativos; las comisiones de pago deben ser inferiores al 100 %.","Projected monthly profit":"Beneficio mensual previsto","Revenue: ":"Ingresos: ","Contribution after fees: ":"Contribución después de comisiones: ","per unit":"por unidad","Break-even: ":"Punto de equilibrio: ","Not reached":"No alcanzado","Net margin: ":"Margen neto: ","Check sensitivity inputs":"Revisa los datos de sensibilidad","Fixed and variable costs cannot be negative. Price must exceed variable cost and all sales volumes must be non-negative.":"Los costes fijos y variables no pueden ser negativos. El precio debe ser superior al coste variable y todos los volúmenes de ventas deben ser no negativos.","Low volume profit: ":"Beneficio con volumen bajo: ","Planned volume profit: ":"Beneficio con volumen previsto: ","High volume profit: ":"Beneficio con volumen alto: ","Check cash-flow assumptions":"Revisa los supuestos del flujo de caja","Enter non-negative cash amounts, 1–24 months and a monthly inflow change from above -100% to 100%.":"Introduce importes de efectivo no negativos, un periodo de 1 a 24 meses y una variación mensual de las entradas superior al -100 % y de hasta el 100 %.","Projected ending cash":"Saldo final de caja previsto","Lowest projected balance: ":"Saldo mínimo previsto: ","Total inflows: ":"Total de entradas: ","Total outflows: ":"Total de salidas: ","Period: ":"Periodo: ","months":"meses"},"fr":{"Check contribution inputs":"Vérifiez les données de contribution","Selling price must be greater than zero, and variable cost must be lower than the selling price.":"Le prix de vente doit être supérieur à zéro et le coût variable doit être inférieur au prix de vente.","Contribution per unit":"Contribution par unité","Contribution margin: ":"Marge sur coûts variables : ","Break-even volume: ":"Volume au seuil de rentabilité : ","No fixed cost entered":"Aucun coût fixe saisi","Check day values":"Vérifiez les valeurs en jours","Inventory days: ":"Jours de stock : ","Receivable days: ":"Jours de créances : ","Payable days: ":"Jours de dettes : ","Cash conversion cycle":"Cycle de conversion de trésorerie","Check inventory values":"Vérifiez les valeurs de stock","Inventory value cannot be negative and the annual carrying-cost rate must be from 0% to 100%.":"La valeur du stock ne peut pas être négative et le taux annuel de possession doit être compris entre 0 % et 100 %.","Annual inventory carrying cost":"Coût annuel de possession des stocks","Monthly estimate: ":"Estimation mensuelle : ","Rate applied to average inventory value: ":"Taux appliqué à la valeur moyenne du stock : ","Check expense and revenue":"Vérifiez les charges et le chiffre d’affaires","Operating expenses cannot be negative and revenue must be greater than zero.":"Les charges d’exploitation ne peuvent pas être négatives et le chiffre d’affaires doit être supérieur à zéro.","Operating expense ratio":"Ratio des charges d’exploitation","Revenue remaining before other costs: ":"Chiffre d’affaires restant avant les autres coûts : ","Check receivable figures":"Vérifiez les montants à recevoir","Average receivables cannot be negative. Credit sales and period days must be greater than zero.":"Les créances moyennes ne peuvent pas être négatives. Les ventes à crédit et le nombre de jours de la période doivent être supérieurs à zéro.","Days sales outstanding":"Délai moyen de recouvrement","Credit sales in period: ":"Ventes à crédit de la période : ","Period length: ":"Durée de la période : ","Check project figures":"Vérifiez les chiffres du projet","Revenue and project costs must be non-negative.":"Le chiffre d’affaires et les coûts du projet ne peuvent pas être négatifs.","Estimated project profit":"Bénéfice estimé du projet","Total entered project costs: ":"Total des coûts saisis pour le projet : ","Project margin: ":"Marge du projet : ","Check scenario assumptions":"Vérifiez les hypothèses du scénario","Price must be positive; costs and units cannot be negative; payment fees must be below 100%.":"Le prix doit être positif ; les coûts et les unités ne peuvent pas être négatifs ; les frais de paiement doivent être inférieurs à 100 %.","Projected monthly profit":"Bénéfice mensuel prévisionnel","Revenue: ":"Chiffre d’affaires : ","Contribution after fees: ":"Contribution après frais : ","per unit":"par unité","Break-even: ":"Seuil de rentabilité : ","Not reached":"Non atteint","Net margin: ":"Marge nette : ","Check sensitivity inputs":"Vérifiez les données de sensibilité","Fixed and variable costs cannot be negative. Price must exceed variable cost and all sales volumes must be non-negative.":"Les coûts fixes et variables ne peuvent pas être négatifs. Le prix doit être supérieur au coût variable et tous les volumes de vente doivent être positifs ou nuls.","Low volume profit: ":"Bénéfice avec volume bas : ","Planned volume profit: ":"Bénéfice avec volume prévu : ","High volume profit: ":"Bénéfice avec volume élevé : ","Check cash-flow assumptions":"Vérifiez les hypothèses de trésorerie","Enter non-negative cash amounts, 1–24 months and a monthly inflow change from above -100% to 100%.":"Saisissez des montants de trésorerie positifs ou nuls, une période de 1 à 24 mois et une variation mensuelle des encaissements supérieure à -100 % et inférieure ou égale à 100 %.","Projected ending cash":"Solde de trésorerie final prévisionnel","Lowest projected balance: ":"Solde minimal prévisionnel : ","Total inflows: ":"Total des encaissements : ","Total outflows: ":"Total des décaissements : ","Period: ":"Période : ","months":"mois"},"zh":{"Check contribution inputs":"请检查边际贡献数据","Selling price must be greater than zero, and variable cost must be lower than the selling price.":"售价必须大于零，且变动成本必须低于售价。","Contribution per unit":"单位边际贡献","Contribution margin: ":"边际贡献率：","Break-even volume: ":"盈亏平衡销量：","No fixed cost entered":"未输入固定成本","Check day values":"请检查天数","Inventory days: ":"库存天数：","Receivable days: ":"应收天数：","Payable days: ":"应付天数：","Cash conversion cycle":"现金转换周期","Check inventory values":"请检查库存数据","Inventory value cannot be negative and the annual carrying-cost rate must be from 0% to 100%.":"库存价值不能为负数，年度持有成本率必须在 0% 至 100% 之间。","Annual inventory carrying cost":"年度库存持有成本","Monthly estimate: ":"月度估算：","Rate applied to average inventory value: ":"应用于平均库存价值的费率：","Check expense and revenue":"请检查费用和收入","Operating expenses cannot be negative and revenue must be greater than zero.":"运营费用不能为负数，收入必须大于零。","Operating expense ratio":"运营费用率","Revenue remaining before other costs: ":"扣除其他成本前的剩余收入：","Check receivable figures":"请检查应收数据","Average receivables cannot be negative. Credit sales and period days must be greater than zero.":"平均应收账款不能为负数。赊销额和期间天数必须大于零。","Days sales outstanding":"应收账款周转天数","Credit sales in period: ":"期间赊销额：","Period length: ":"期间长度：","Check project figures":"请检查项目数据","Revenue and project costs must be non-negative.":"项目收入和成本不能为负数。","Estimated project profit":"预计项目利润","Total entered project costs: ":"已输入的项目成本总额：","Project margin: ":"项目利润率：","Check scenario assumptions":"请检查情景假设","Price must be positive; costs and units cannot be negative; payment fees must be below 100%.":"价格必须为正数；成本和数量不能为负数；支付手续费必须低于 100%。","Projected monthly profit":"预计月利润","Revenue: ":"收入：","Contribution after fees: ":"扣除手续费后的边际贡献：","per unit":"每单位","Break-even: ":"盈亏平衡点：","Not reached":"尚未达到","Net margin: ":"净利润率：","Check sensitivity inputs":"请检查敏感性分析数据","Fixed and variable costs cannot be negative. Price must exceed variable cost and all sales volumes must be non-negative.":"固定成本和变动成本不能为负数。售价必须高于变动成本，所有销量均不能为负数。","Low volume profit: ":"低销量利润：","Planned volume profit: ":"计划销量利润：","High volume profit: ":"高销量利润：","Check cash-flow assumptions":"请检查现金流假设","Enter non-negative cash amounts, 1–24 months and a monthly inflow change from above -100% to 100%.":"请输入非负现金金额、1 至 24 个月的期限，以及大于 -100% 且不超过 100% 的月度流入变化率。","Projected ending cash":"预计期末现金","Lowest projected balance: ":"预计最低余额：","Total inflows: ":"流入总额：","Total outflows: ":"流出总额：","Period: ":"期间：","months":"个月"}};
const extraResultTranslations = {"pt":{"Check average order value inputs":"Verifique os dados do valor médio por encomenda","Revenue must be finite and greater than zero; completed order count must be a positive whole number.":"A receita tem de ser um valor válido superior a zero e o número de encomendas concluídas tem de ser um número inteiro positivo.","Revenue and completed order count must be greater than zero.":"A receita e o número de encomendas concluídas têm de ser superiores a zero.","Average order value":"Valor médio por encomenda","Total revenue: ":"Receita total: ","Completed orders: ":"Encomendas concluídas: ","Check churn inputs":"Verifique os dados de cancelamento","Starting and lost customer counts must be whole numbers; starting customers must be positive and lost customers cannot exceed the starting count.":"Os números de clientes iniciais e perdidos têm de ser inteiros; os clientes iniciais têm de ser positivos e os clientes perdidos não podem ultrapassar o total inicial.","Starting customers must be greater than zero and lost customers cannot exceed the starting count.":"O número inicial de clientes tem de ser superior a zero e os clientes perdidos não podem exceder esse total.","Customer churn rate":"Taxa de cancelamento de clientes","Lost customers: ":"Clientes perdidos: ","Customers retained: ":"Clientes retidos: ","Check payment fee inputs":"Verifique os dados das taxas de pagamento","Processing fees cannot exceed the transaction amount.":"As taxas de processamento não podem ultrapassar o valor da transação.","Transaction amount must be greater than zero; percentage and fixed fees cannot be negative, and the rate cannot exceed 100%.":"O valor da transação tem de ser superior a zero; as taxas percentuais e fixas não podem ser negativas e a taxa não pode exceder 100%.","Estimated processing fee":"Taxa de processamento estimada","Net amount received: ":"Valor líquido recebido: ","Effective fee rate: ":"Taxa efetiva: ","Check retention assumptions":"Verifique os pressupostos de retenção","Starting customers must be non-negative; churn must be 0%–100%; revenue and margins must be valid.":"O número inicial de clientes não pode ser negativo; o cancelamento deve estar entre 0% e 100%; a receita e as margens têm de ser válidas.","Projected active customers":"Clientes ativos previstos","Monthly revenue: ":"Receita mensal: ","Cumulative gross profit: ":"Lucro bruto acumulado: ","Forecast period: ":"Período da previsão: "},"es":{"Check average order value inputs":"Revisa los datos del valor medio del pedido","Revenue and completed order count must be greater than zero.":"Los ingresos y el número de pedidos completados deben ser mayores que cero.","Average order value":"Valor medio del pedido","Total revenue: ":"Ingresos totales: ","Completed orders: ":"Pedidos completados: ","Check churn inputs":"Revisa los datos de abandono","Starting customers must be greater than zero and lost customers cannot exceed the starting count.":"Los clientes iniciales deben ser mayores que cero y los clientes perdidos no pueden superar esa cifra.","Customer churn rate":"Tasa de abandono de clientes","Lost customers: ":"Clientes perdidos: ","Customers retained: ":"Clientes retenidos: ","Check payment fee inputs":"Revisa los datos de las comisiones","Transaction amount must be greater than zero; percentage and fixed fees cannot be negative, and the rate cannot exceed 100%.":"El importe debe ser mayor que cero; las comisiones porcentuales y fijas no pueden ser negativas ni la tasa superar el 100 %.","Estimated processing fee":"Comisión de procesamiento estimada","Net amount received: ":"Importe neto recibido: ","Effective fee rate: ":"Tasa efectiva de comisión: ","Check retention assumptions":"Revisa los supuestos de retención","Starting customers must be non-negative; churn must be 0%–100%; revenue and margins must be valid.":"Los clientes iniciales no pueden ser negativos; el abandono debe estar entre el 0 % y el 100 %; los ingresos y márgenes deben ser válidos.","Projected active customers":"Clientes activos previstos","Monthly revenue: ":"Ingresos mensuales: ","Cumulative gross profit: ":"Beneficio bruto acumulado: ","Forecast period: ":"Periodo previsto: ","Revenue must be finite and greater than zero; completed order count must be a positive whole number.":"Los ingresos deben ser válidos y mayores que cero; el número de pedidos completados debe ser un entero positivo.","Starting and lost customer counts must be whole numbers; starting customers must be positive and lost customers cannot exceed the starting count.":"Los clientes iniciales y perdidos deben ser números enteros; los clientes iniciales deben ser positivos y los perdidos no pueden superar el total inicial.","Processing fees cannot exceed the transaction amount.":"Las comisiones de procesamiento no pueden superar el importe de la transacción."},"fr":{"Check average order value inputs":"Vérifiez les données du panier moyen","Revenue and completed order count must be greater than zero.":"Le chiffre d’affaires et le nombre de commandes terminées doivent être supérieurs à zéro.","Average order value":"Valeur moyenne des commandes","Total revenue: ":"Chiffre d’affaires total : ","Completed orders: ":"Commandes terminées : ","Check churn inputs":"Vérifiez les données d’attrition","Starting customers must be greater than zero and lost customers cannot exceed the starting count.":"Le nombre initial de clients doit être supérieur à zéro et les clients perdus ne peuvent pas dépasser ce nombre.","Customer churn rate":"Taux d’attrition des clients","Lost customers: ":"Clients perdus : ","Customers retained: ":"Clients conservés : ","Check payment fee inputs":"Vérifiez les données des frais de paiement","Transaction amount must be greater than zero; percentage and fixed fees cannot be negative, and the rate cannot exceed 100%.":"Le montant doit être supérieur à zéro ; les frais fixes et en pourcentage ne peuvent pas être négatifs et le taux ne peut pas dépasser 100 %.","Estimated processing fee":"Frais de traitement estimés","Net amount received: ":"Montant net reçu : ","Effective fee rate: ":"Taux de frais effectif : ","Check retention assumptions":"Vérifiez les hypothèses de fidélisation","Starting customers must be non-negative; churn must be 0%–100%; revenue and margins must be valid.":"Le nombre initial de clients ne peut pas être négatif ; l’attrition doit être comprise entre 0 % et 100 % ; le chiffre d’affaires et les marges doivent être valides.","Projected active customers":"Clients actifs prévus","Monthly revenue: ":"Chiffre d’affaires mensuel : ","Cumulative gross profit: ":"Bénéfice brut cumulé : ","Forecast period: ":"Période de prévision : ","Revenue must be finite and greater than zero; completed order count must be a positive whole number.":"Le chiffre d’affaires doit être valide et supérieur à zéro ; le nombre de commandes terminées doit être un entier positif.","Starting and lost customer counts must be whole numbers; starting customers must be positive and lost customers cannot exceed the starting count.":"Les nombres de clients initiaux et perdus doivent être des entiers ; le nombre initial doit être positif et les clients perdus ne peuvent pas le dépasser.","Processing fees cannot exceed the transaction amount.":"Les frais de traitement ne peuvent pas dépasser le montant de la transaction."},"zh":{"Check average order value inputs":"请检查平均订单金额数据","Revenue and completed order count must be greater than zero.":"销售收入和已完成订单数量必须大于零。","Average order value":"平均订单金额","Total revenue: ":"总收入：","Completed orders: ":"已完成订单：","Check churn inputs":"请检查客户流失数据","Starting customers must be greater than zero and lost customers cannot exceed the starting count.":"期初客户数必须大于零，流失客户数不能超过期初客户数。","Customer churn rate":"客户流失率","Lost customers: ":"流失客户：","Customers retained: ":"留存客户：","Check payment fee inputs":"请检查支付手续费数据","Transaction amount must be greater than zero; percentage and fixed fees cannot be negative, and the rate cannot exceed 100%.":"交易金额必须大于零；百分比费用和固定费用不能为负数，费率不能超过 100%。","Estimated processing fee":"预计支付处理费","Net amount received: ":"实际净收款：","Effective fee rate: ":"实际手续费率：","Check retention assumptions":"请检查客户留存假设","Starting customers must be non-negative; churn must be 0%–100%; revenue and margins must be valid.":"期初客户数不能为负数；流失率必须在 0% 至 100% 之间；收入和利润率必须有效。","Projected active customers":"预计活跃客户数","Monthly revenue: ":"月收入：","Cumulative gross profit: ":"累计毛利润：","Forecast period: ":"预测期间：","Revenue must be finite and greater than zero; completed order count must be a positive whole number.":"销售收入必须是大于零的有效数值；已完成订单数量必须为正整数。","Starting and lost customer counts must be whole numbers; starting customers must be positive and lost customers cannot exceed the starting count.":"期初客户数和流失客户数必须为整数；期初客户数必须大于零，流失客户数不能超过期初客户数。","Processing fees cannot exceed the transaction amount.":"支付处理费不能超过交易金额。"},"en":{"Revenue must be finite and greater than zero; completed order count must be a positive whole number.":"Revenue must be finite and greater than zero; completed order count must be a positive whole number.","Starting and lost customer counts must be whole numbers; starting customers must be positive and lost customers cannot exceed the starting count.":"Starting and lost customer counts must be whole numbers; starting customers must be positive and lost customers cannot exceed the starting count.","Processing fees cannot exceed the transaction amount.":"Processing fees cannot exceed the transaction amount."}};
function localizeResultText(text) {
  let value = String(text == null ? "" : text);
  const phrases = { ...(resultTranslations[resultLocale] || {}), ...(extraResultTranslations[resultLocale] || {}) };
  for (const key of Object.keys(phrases).sort((a,b) => b.length-a.length)) {
    value = value.split(key).join(phrases[key]);
  }
  return value;
}
function result(title,main,detail){return {title:localizeResultText(title),main:main,detail:localizeResultText(detail)};}
function calculate(form){
  const type=form.dataset.tool;
  if(type==="margin"){
    const revenue=value(form,"revenue"),cost=value(form,"cost");
    if(revenue<=0)return result("Enter a selling price","—","Revenue must be greater than zero to calculate a margin.");
    const profit=revenue-cost,margin=profit/revenue*100,markup=cost>0?profit/cost*100:null;
    return result("Profit",fmt(profit), "Profit margin: "+fmt(margin)+"%"+(markup===null?"":" · Markup: "+fmt(markup)+"%"));
  }
  if(type==="markup"){
    const cost=value(form,"cost"),markup=value(form,"markup");
    if(cost<=0)return result("Enter a cost","—","Cost must be greater than zero to calculate a selling price.");
    const profit=cost*markup/100,price=cost+profit,margin=price>0?profit/price*100:0;
    return result("Suggested selling price",fmt(price),"Profit: "+fmt(profit)+" · Resulting margin: "+fmt(margin)+"%");
  }
  if(type==="breakeven"){
    const fixed=value(form,"fixed"),price=value(form,"price"),variable=value(form,"variable");
    const contribution=price-variable;
    if(price<=0||contribution<=0)return result("Check your unit figures","—","Selling price must be greater than variable cost per unit.");
    const units=Math.ceil(fixed/contribution),revenue=units*price;
    return result("Units to break even",units.toLocaleString(),"Break-even sales: "+fmt(revenue)+" · Contribution per unit: "+fmt(contribution));
  }
  if(type==="vat"){
    const amount=value(form,"amount"),rate=value(form,"rate"),mode=form.elements.mode.value;
    if(rate<0||rate>100)return result("Check the VAT rate","—","Enter a rate from 0% to 100%.");
    if(mode==="remove"){
      const net=amount/(1+rate/100),tax=amount-net;
      return result("Amount before VAT",fmt(net),"VAT included: "+fmt(tax)+" · Gross amount: "+fmt(amount));
    }
    const tax=amount*rate/100,gross=amount+tax;
    return result("Total including VAT",fmt(gross),"VAT amount: "+fmt(tax)+" · Net amount: "+fmt(amount));
  }
  if(type==="hourly"){
    const income=value(form,"income"),hours=value(form,"hours"),weeks=value(form,"weeks"),overhead=value(form,"overhead");
    if(hours<=0||weeks<=0||overhead<0)return result("Check your working hours","—","Billable hours and billable weeks must be greater than zero.");
    const totalHours=hours*weeks,required=income*(1+overhead/100),rate=required/totalHours;
    return result("Estimated hourly rate",fmt(rate),"Annual billable hours: "+fmt(totalHours)+" · Revenue target incl. overhead: "+fmt(required));
  }
  if(type==="discount"){
    const price=value(form,"price"),discount=value(form,"discount");
    if(discount<0||discount>100)return result("Check the discount","—","Enter a discount between 0% and 100%.");
    const saving=price*discount/100,final=price-saving;
    return result("Discounted price",fmt(final),"You save: "+fmt(saving)+" · Original price: "+fmt(price));
  }
  if(type==="commission"){
    const sales=value(form,"sales"),rate=value(form,"rate"),bonus=value(form,"bonus");
    if(rate<0||rate>100)return result("Check the commission rate","—","Enter a commission rate from 0% to 100%.");
    const commission=sales*rate/100;
    return result("Commission earned",fmt(commission),"Estimated total payout including bonus: "+fmt(commission+bonus));
  }
  if(type==="loan"){
    const principal=value(form,"principal"),annualRate=value(form,"rate"),months=value(form,"months");
    if(principal<=0||months<=0||annualRate<0||annualRate>100)return result("Check the loan inputs","—","Enter a positive loan amount and term, with an annual rate from 0% to 100%.");
    const monthlyRate=annualRate/1200;
    const payment=monthlyRate===0?principal/months:principal*monthlyRate/(1-Math.pow(1+monthlyRate,-months));
    const total=payment*months;
    return result("Estimated monthly payment",fmt(payment),"Total repayments: "+fmt(total)+" · Estimated interest: "+fmt(total-principal));
  }
  if(type==="runway"){
    const cash=value(form,"cash"),burn=value(form,"burn");
    if(cash<0||burn<0)return result("Check the cash figures","—","Enter non-negative values.");
    if(burn===0)return result("No monthly cash burn","—","At a zero net burn rate, this simple model does not show a cash runway limit.");
    return result("Estimated cash runway",fmt(cash/burn)+" months","Available cash: "+fmt(cash)+" · Monthly net cash burn: "+fmt(burn));
  }
  if(type==="growth"){
    const previous=value(form,"previous"),current=value(form,"current");
    if(previous<=0)return result("Enter previous-period sales","—","A percentage change requires a previous-period amount greater than zero.");
    const change=current-previous,rate=change/previous*100;
    return result("Sales change",fmt(change),"Percentage change: "+fmt(rate)+"% · Previous period: "+fmt(previous));
  }
  if(type==="inventory"){
    const cogs=value(form,"cogs"),inventory=value(form,"inventory");
    if(inventory<=0)return result("Enter average inventory","—","Average inventory must be greater than zero.");
    if(cogs<0)return result("Check cost of goods sold","—","Enter a non-negative amount.");
    const turnover=cogs/inventory,days=turnover>0?365/turnover:null;
    return result("Inventory turnover",fmt(turnover)+" times","Estimated days inventory: "+(days===null?"—":fmt(days))+" · Based on a 365-day year.");
  }
  if(type==="netprofit"){
    const revenue=value(form,"revenue"),direct=value(form,"direct"),operating=value(form,"operating");
    if(revenue<=0)return result("Enter total revenue","—","Revenue must be greater than zero to calculate a net margin.");
    const profit=revenue-direct-operating,margin=profit/revenue*100;
    return result("Estimated net profit",fmt(profit),"Net profit margin: "+fmt(margin)+"% · Total entered costs: "+fmt(direct+operating));
  }
  if(type==="unitcost"){
    const total=value(form,"total"),units=value(form,"units");
    if(units<=0)return result("Enter a quantity","—","Number of units must be greater than zero.");
    return result("Average cost per unit",fmt(total/units),"Total cost: "+fmt(total)+" · Units: "+units.toLocaleString());
  }
  if(type==="salestax"){
    const amount=value(form,"amount"),rate=value(form,"rate"),mode=form.elements.mode.value;
    if(amount<0||rate<0||rate>100)return result("Check the tax figures","—","Enter a non-negative amount and a rate from 0% to 100%.");
    if(mode==="remove"){
      const net=amount/(1+rate/100),tax=amount-net;
      return result("Amount before sales tax",fmt(net),"Tax included: "+fmt(tax)+" · Total entered: "+fmt(amount));
    }
    const tax=amount*rate/100;
    return result("Total including sales tax",fmt(amount+tax),"Sales tax: "+fmt(tax)+" · Pre-tax amount: "+fmt(amount));
  }

  if(type==="pricing"){
    const cost=value(form,"cost"),overhead=value(form,"overhead"),margin=value(form,"margin"),feeRate=value(form,"feeRate"),fixedFee=value(form,"fixedFee");
    if(cost<0||overhead<0||fixedFee<0||margin<0||margin>=100||feeRate<0||feeRate>=100||margin+feeRate>=100)
      return result("Check your pricing assumptions","—","Costs and fees must be non-negative, and target margin plus payment fee must be below 100%.");
    const price=(cost+overhead+fixedFee)/(1-(margin+feeRate)/100);
    const fee=price*feeRate/100+fixedFee,profit=price-fee-cost-overhead;
    return result("Suggested selling price",fmt(price),"Estimated payment fee: "+fmt(fee)+" · Profit after entered costs and fees: "+fmt(profit)+" · Target margin: "+fmt(margin)+"%");
  }
  if(type==="cac"){
    const spend=value(form,"marketing")+value(form,"sales"),customers=value(form,"customers");
    if(customers<=0)return result("Enter new customers acquired","—","The customer count must be greater than zero.");
    return result("Customer acquisition cost",fmt(spend/customers),"Combined marketing and sales spend: "+fmt(spend)+" · New customers: "+customers.toLocaleString());
  }
  if(type==="ltv"){
    const purchase=value(form,"purchaseValue"),frequency=value(form,"frequency"),years=value(form,"lifespan"),margin=value(form,"grossMargin"),cac=value(form,"cac");
    if(purchase<=0||frequency<=0||years<=0||margin<0||margin>100||cac<0)
      return result("Check your customer assumptions","—","Purchase value, frequency and lifespan must be greater than zero. Gross margin must be 0% to 100%.");
    const revenue=purchase*frequency*years,grossProfit=revenue*margin/100,ratio=cac>0?grossProfit/cac:null;
    return result("Gross-profit lifetime value",fmt(grossProfit),"Estimated lifetime revenue: "+fmt(revenue)+" · Gross margin: "+fmt(margin)+"%"+(ratio===null?"":" · LTV:CAC ratio: "+fmt(ratio)+":1"));
  }
  if(type==="roi"){
    const investment=value(form,"initial"),returned=value(form,"returned"),additional=value(form,"additional");
    if(investment<=0||returned<0||additional<0)return result("Check the investment figures","—","Initial investment must be greater than zero. Other values cannot be negative.");
    const totalCost=investment+additional,net=returned-totalCost,roi=net/totalCost*100;
    return result("Return on investment",fmt(roi)+"%","Estimated net gain: "+fmt(net)+" · Total cost basis: "+fmt(investment+additional));
  }
  if(type==="reorder"){
    const daily=value(form,"daily"),lead=value(form,"leadTime"),safety=value(form,"safetyStock");
    if(daily<0||lead<0||safety<0)return result("Check stock inputs","—","Daily usage, lead time and safety stock cannot be negative.");
    const demand=daily*lead,point=Math.ceil(demand+safety);
    return result("Reorder when stock reaches",point.toLocaleString()+" units","Expected demand during lead time: "+fmt(demand)+" units · Safety stock: "+fmt(safety)+" units");
  }
  if(type==="cashforecast"){
    const opening=value(form,"opening"),inflows=value(form,"inflows"),outflows=value(form,"outflows"),months=value(form,"months");
    if(opening<0||inflows<0||outflows<0||months<1||months>24||!Number.isInteger(months))
      return result("Check forecast inputs","—","Enter non-negative cash values and a whole forecast period between 1 and 24 months.");
    const net=inflows-outflows,ending=opening+net*months;
    let detail="Monthly net cash movement: "+fmt(net)+" · Projected ending cash: "+fmt(ending);
    if(net<0){
      const depletion=opening/Math.abs(net);
      detail+=" · Estimated cash depletion: "+fmt(depletion)+" months";
    } else if(net>0){
      detail+=" · Cash increases by "+fmt(net)+" each month in this simple model";
    }
    return result("Projected cash after "+months+" months",fmt(ending),detail);
  }
  if(type==="revenue"){
    const target=value(form,"profitTarget"),fixed=value(form,"fixed"),variable=value(form,"variableRate"),average=value(form,"averageSale");
    if(target<0||fixed<0||variable<0||variable>=100||average<=0)
      return result("Check your sales target inputs","—","Profit target and fixed costs cannot be negative. Variable costs must be below 100%, and average sale must be greater than zero.");
    const contribution=1-variable/100,revenue=(target+fixed)/contribution,transactions=Math.ceil(revenue/average);
    return result("Required revenue target",fmt(revenue),"Estimated sales required: "+transactions.toLocaleString()+" · Contribution margin: "+fmt(contribution*100)+"% · Target profit: "+fmt(target));
  }
  if(type==="contribution"){
    const price=value(form,"price"),variable=value(form,"variable"),fixed=value(form,"fixed");
    if(price<=0||variable<0||fixed<0||variable>=price)return result("Check contribution inputs","—","Selling price must be greater than zero, and variable cost must be lower than the selling price.");
    const contribution=price-variable,ratio=contribution/price*100,units=fixed>0?Math.ceil(fixed/contribution):0;
    return result("Contribution per unit",fmt(contribution),"Contribution margin: "+fmt(ratio)+"% · Break-even volume: "+(fixed>0?units.toLocaleString()+" units":"No fixed cost entered"));
  }
  if(type==="cashcycle"){
    const inventory=value(form,"inventoryDays"),receivable=value(form,"receivableDays"),payable=value(form,"payableDays");
    if(inventory<0||receivable<0||payable<0)return result("Check day values","—","Inventory, receivable and payable days cannot be negative.");
    const cycle=inventory+receivable-payable;
    return result("Cash conversion cycle",fmt(cycle)+" days","Inventory days: "+fmt(inventory)+" · Receivable days: "+fmt(receivable)+" · Payable days: "+fmt(payable));
  }
  if(type==="carrying"){
    const inventory=value(form,"inventory"),rate=value(form,"rate");
    if(inventory<0||rate<0||rate>100)return result("Check inventory values","—","Inventory value cannot be negative and the annual carrying-cost rate must be from 0% to 100%.");
    const annual=inventory*rate/100,monthly=annual/12;
    return result("Annual inventory carrying cost",fmt(annual),"Monthly estimate: "+fmt(monthly)+" · Rate applied to average inventory value: "+fmt(rate)+"%");
  }
  if(type==="opex"){
    const expenses=value(form,"expenses"),revenue=value(form,"revenue");
    if(expenses<0||revenue<=0)return result("Check expense and revenue","—","Operating expenses cannot be negative and revenue must be greater than zero.");
    const ratio=expenses/revenue*100,remaining=revenue-expenses;
    return result("Operating expense ratio",fmt(ratio)+"%","Operating expenses: "+fmt(expenses)+" · Revenue remaining before other costs: "+fmt(remaining));
  }
  if(type==="dso"){
    const receivables=value(form,"receivables"),sales=value(form,"sales"),days=value(form,"days");
    if(receivables<0||sales<=0||days<=0)return result("Check receivable figures","—","Average receivables cannot be negative. Credit sales and period days must be greater than zero.");
    const dso=receivables/sales*days;
    return result("Days sales outstanding",fmt(dso)+" days","Average receivables: "+fmt(receivables)+" · Credit sales in period: "+fmt(sales)+" · Period length: "+days+" days");
  }
  if(type==="projectprofit"){
    const revenue=value(form,"revenue"),labour=value(form,"labour"),materials=value(form,"materials"),other=value(form,"other");
    if(revenue<0||labour<0||materials<0||other<0)return result("Check project figures","—","Revenue and project costs must be non-negative.");
    const costs=labour+materials+other,profit=revenue-costs,margin=revenue>0?profit/revenue*100:0;
    return result("Estimated project profit",fmt(profit),"Total entered project costs: "+fmt(costs)+" · Project margin: "+fmt(margin)+"%");
  }
  if(type==="propricing"){
    const price=value(form,"price"),cost=value(form,"unitCost"),volume=value(form,"volume"),overhead=value(form,"overhead"),fee=value(form,"fee");
    if(price<=0||cost<0||volume<0||overhead<0||fee<0||fee>=100)return result("Check scenario assumptions","—","Price must be positive; costs and units cannot be negative; payment fees must be below 100%.");
    const contribution=price*(1-fee/100)-cost,monthlyProfit=contribution*volume-overhead,breakEven=contribution>0?Math.ceil(overhead/contribution):null,revenue=price*volume,margin=revenue>0?monthlyProfit/revenue*100:0;
    return result("Projected monthly profit",fmt(monthlyProfit),"Revenue: "+fmt(revenue)+" · Contribution after fees: "+fmt(contribution)+" per unit · Break-even: "+(breakEven===null?"Not reached":breakEven.toLocaleString()+" units")+" · Net margin: "+fmt(margin)+"%");
  }
  if(type==="prosensitivity"){
    const fixed=value(form,"fixed"),price=value(form,"price"),variable=value(form,"variable"),low=value(form,"low"),base=value(form,"base"),high=value(form,"high");
    if(fixed<0||price<=0||variable<0||variable>=price||low<0||base<0||high<0)return result("Check sensitivity inputs","—","Fixed and variable costs cannot be negative. Price must exceed variable cost and all sales volumes must be non-negative.");
    const contribution=price-variable,breakEven=Math.ceil(fixed/contribution),profitAt=units=>units*contribution-fixed;
    return result("Break-even volume",breakEven.toLocaleString()+" units","Low volume profit: "+fmt(profitAt(low))+" · Planned volume profit: "+fmt(profitAt(base))+" · High volume profit: "+fmt(profitAt(high)));
  }
  if(type==="procash"){
    const opening=value(form,"opening"),inflows=value(form,"inflows"),fixed=value(form,"fixed"),variable=value(form,"variable"),months=value(form,"months"),growth=value(form,"growth");
    if(opening<0||inflows<0||fixed<0||variable<0||months<1||months>24||!Number.isInteger(months)||growth<=-100||growth>100)return result("Check cash-flow assumptions","—","Enter non-negative cash amounts, 1–24 months and a monthly inflow change from above -100% to 100%.");
    let balance=opening,lowest=opening,totalInflow=0,totalOutflow=0;
    for(let month=0;month<months;month++){const incoming=inflows*Math.pow(1+growth/100,month),outgoing=fixed+variable;balance+=incoming-outgoing;totalInflow+=incoming;totalOutflow+=outgoing;lowest=Math.min(lowest,balance);}
    return result("Projected ending cash",fmt(balance),"Lowest projected balance: "+fmt(lowest)+" · Total inflows: "+fmt(totalInflow)+" · Total outflows: "+fmt(totalOutflow)+" · Period: "+months+" months");
  }

  if(type==="ordervalue"){
    const revenue=value(form,"revenue"),orders=value(form,"orders");
    if(!Number.isFinite(revenue)||!Number.isFinite(orders)||revenue<=0||!Number.isInteger(orders)||orders<=0)return result("Check average order value inputs","—","Revenue must be finite and greater than zero; completed order count must be a positive whole number.");
    return result("Average order value",fmt(revenue/orders),"Total revenue: "+fmt(revenue)+" · Completed orders: "+orders.toLocaleString());
  }
  if(type==="churn"){
    const starting=value(form,"starting"),lost=value(form,"lost");
    if(!Number.isFinite(starting)||!Number.isFinite(lost)||starting<=0||!Number.isInteger(starting)||!Number.isInteger(lost)||lost<0||lost>starting)return result("Check churn inputs","—","Starting and lost customer counts must be whole numbers; starting customers must be positive and lost customers cannot exceed the starting count.");
    return result("Customer churn rate",fmt(lost/starting*100)+"%","Lost customers: "+lost.toLocaleString()+" · Customers retained: "+(starting-lost).toLocaleString());
  }
  if(type==="processing"){
    const amount=value(form,"amount"),rate=value(form,"rate"),fixedFee=value(form,"fixedFee");
    if(!Number.isFinite(amount)||!Number.isFinite(rate)||!Number.isFinite(fixedFee)||amount<=0||rate<0||rate>100||fixedFee<0)return result("Check payment fee inputs","—","Transaction amount must be greater than zero; percentage and fixed fees cannot be negative, and the rate cannot exceed 100%.");
    const fee=amount*rate/100+fixedFee;
    if(fee>amount)return result("Check payment fee inputs","—","Processing fees cannot exceed the transaction amount.");
    const net=amount-fee,effective=fee/amount*100;
    return result("Estimated processing fee",fmt(fee),"Net amount received: "+fmt(net)+" · Effective fee rate: "+fmt(effective)+"%");
  }
  if(type==="proretention"){
    const starting=value(form,"starting"),newCustomers=value(form,"newCustomers"),churn=value(form,"churnRate"),average=value(form,"averageRevenue"),margin=value(form,"grossMargin"),months=value(form,"months");
    if(![starting,newCustomers,churn,average,margin,months].every(Number.isFinite)||starting<0||newCustomers<0||churn<0||churn>100||average<0||margin<0||margin>100||months<1||months>24||!Number.isInteger(months))return result("Check retention assumptions","—","Starting customers must be non-negative; churn must be 0%–100%; revenue and margins must be valid.");
    let customers=starting,cumulativeGrossProfit=0,monthlyRevenue=0;
    for(let month=0;month<months;month++){customers=customers*(1-churn/100)+newCustomers;monthlyRevenue=customers*average;cumulativeGrossProfit+=monthlyRevenue*margin/100;}
    return result("Projected active customers",fmt(customers),"Monthly revenue: "+fmt(monthlyRevenue)+" · Cumulative gross profit: "+fmt(cumulativeGrossProfit)+" · Forecast period: "+months+" months");
  }
  return result("Result","—","Enter your figures to calculate.");
}
function update(form){
  const output=form.querySelector(".tool-result");
  const values=calculate(form);
  output.querySelector("#result-label").textContent=values.title;
  output.querySelector("#result-main").textContent=values.main;
  output.querySelector("#result-detail").textContent=values.detail;
}

function toolUiText(key){
 const locale=(document.documentElement.lang||"en").toLowerCase().slice(0,2);
 const labels={en:{"Copy result":"Copy result","Download CSV":"Download CSV","Result copied.":"Result copied.","CSV file downloaded.":"CSV file downloaded.","Could not copy. Select and copy the result manually.":"Could not copy. Select and copy the result manually."},pt:{"Copy result":"Copiar resultado","Download CSV":"Descarregar CSV","Result copied.":"Resultado copiado.","CSV file downloaded.":"Ficheiro CSV descarregado.","Could not copy. Select and copy the result manually.":"Não foi possível copiar. Selecione e copie o resultado manualmente."},es:{"Copy result":"Copiar resultado","Download CSV":"Descargar CSV","Result copied.":"Resultado copiado.","CSV file downloaded.":"Archivo CSV descargado.","Could not copy. Select and copy the result manually.":"No se pudo copiar. Selecciona y copia el resultado manualmente."},fr:{"Copy result":"Copier le résultat","Download CSV":"Télécharger le CSV","Result copied.":"Résultat copié.","CSV file downloaded.":"Fichier CSV téléchargé.","Could not copy. Select and copy the result manually.":"Impossible de copier. Sélectionnez et copiez le résultat manuellement."},zh:{"Copy result":"复制结果","Download CSV":"下载 CSV","Result copied.":"结果已复制。","CSV file downloaded.":"CSV 文件已下载。","Could not copy. Select and copy the result manually.":"无法复制。请手动选择并复制结果。"}};
 return labels[locale]?.[key]||labels.en[key]||key;
}
function safeCsvCell(value){let text=String(value??"");if(/^\s*[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""').replace(/[\r\n]+/g," ")+'"';}
function getToolResult(form){const box=form.querySelector(".tool-result");const values=[box?.querySelector("#result-label")?.textContent||"Result",box?.querySelector("#result-main")?.textContent||"—",box?.querySelector("#result-detail")?.textContent||""];const inputs=Array.from(form.querySelectorAll("input,select,textarea")).filter(el=>el.name&&el.type!=="button"&&el.type!=="submit").map(el=>[el.closest("label")?.querySelector("span")?.textContent||el.name,el.value]);return {values,inputs};}
async function copyToolResult(form,status){const {values,inputs}=getToolResult(form);const content=[values[0],values[1],values[2],"",...inputs.map(row=>row.join(": "))].join("\n");try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(content);else{const area=document.createElement("textarea");area.value=content;area.setAttribute("readonly","");area.style.position="fixed";area.style.opacity="0";document.body.appendChild(area);area.select();const copied=document.execCommand("copy");area.remove();if(!copied)throw new Error("clipboard unavailable");}status.textContent=toolUiText("Result copied.");}catch{status.textContent=toolUiText("Could not copy. Select and copy the result manually.");}}
function downloadToolResult(form,status){const {values,inputs}=getToolResult(form);const rows=[["Type","Value"],["Metric",values[0]],["Result",values[1]],["Details",values[2]],["Input","Value"],...inputs];const csv="\uFEFF"+rows.map(row=>row.map(safeCsvCell).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a"),slug=(location.pathname.split("/").filter(Boolean).pop()||"business-result").replace(/[^a-z0-9-]/gi,"-");link.href=url;link.download=slug+"-result.csv";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent=toolUiText("CSV file downloaded.");}
function addResultUtilities(form){if(document.body.dataset.proTool||form.querySelector(".tool-utility-actions"))return;const actions=form.querySelector(".tool-actions");if(!actions)return;const wrap=document.createElement("div");wrap.className="tool-utility-actions";const copy=document.createElement("button");copy.type="button";copy.className="tool-button secondary";copy.textContent=toolUiText("Copy result");const csv=document.createElement("button");csv.type="button";csv.className="tool-button secondary";csv.textContent=toolUiText("Download CSV");const status=document.createElement("span");status.className="tool-action-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");copy.addEventListener("click",()=>copyToolResult(form,status));csv.addEventListener("click",()=>downloadToolResult(form,status));wrap.append(copy,csv,status);actions.parentNode.insertBefore(wrap,actions.nextSibling);}

document.querySelectorAll("form[data-tool]").forEach(function(form){
  update(form);
  addResultUtilities(form);
  form.addEventListener("input",function(){update(form);});
  form.addEventListener("change",function(){update(form);});
  form.addEventListener("submit",function(event){event.preventDefault();update(form);});
  form.addEventListener("reset",function(){setTimeout(function(){update(form);},0);});
});
