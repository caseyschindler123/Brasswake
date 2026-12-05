async function chooseCreationAppearance(page, name, path, body='0') {
  await page.getByRole('textbox',{name:'Name',exact:true}).fill(name);
  await page.locator(`[data-a=pick][data-id="${path}"]`).click();
  await page.getByRole('button',{name:'Next',exact:true}).click();
  if(body!=='0')await page.getByRole('combobox',{name:'Body',exact:true}).selectOption(body);
}

module.exports={chooseCreationAppearance};
