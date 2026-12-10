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
