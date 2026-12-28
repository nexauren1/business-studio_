function value(form,name){return Number(form.elements[name].value)||0;}
function fmt(value){return Number(value).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
function positive(value){return Number.isFinite(value)&&value>=0;}
function result(title,main,detail){return {title:title,main:main,detail:detail};}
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
  return result("Result","—","Enter your figures to calculate.");
}
function update(form){
  const output=form.querySelector(".tool-result");
  const values=calculate(form);
  output.querySelector("#result-label").textContent=values.title;
  output.querySelector("#result-main").textContent=values.main;
  output.querySelector("#result-detail").textContent=values.detail;
}
document.querySelectorAll("form[data-tool]").forEach(function(form){
  update(form);
  form.addEventListener("input",function(){update(form);});
  form.addEventListener("change",function(){update(form);});
  form.addEventListener("submit",function(event){event.preventDefault();update(form);});
  form.addEventListener("reset",function(){setTimeout(function(){update(form);},0);});
});
