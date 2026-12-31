# The practice rooms

*Teaching script • L.* Insert the first three pieces where cued in [the main scenes](MAIN.md). These scenes use the same four orders the player works on at the start. The extra demonstration of links belongs to the one incident. All other practice uses a fresh copy. Never address the learner by a class they have not chosen.

## L1 • Tamsin, on deck

Show all four practice orders with Tamsin’s question, the example and the editor. Put the player’s answer on the button below the table. The table can scroll horizontally.

| order_id | customer_id | order_total | order_date |
|---:|---:|---:|---|
| 101 | 8 | 125 | 2026-02-08 |
| 104 | 9 | 850 | 2026-02-04 |
| 102 | 8 | 320 | 2026-02-13 |
| 103 | 7 | 75 | 2026-02-10 |

**Tamsin** “We’ll use these four orders for practice. See the first column, order_id? That’s the order number. What’s the first one?”

**You** “101.”

**Tamsin** “Right. Here’s how to get all four numbers.”

**Worked example** `SELECT order_id FROM orders`

**Tamsin** “That’s a query, an instruction written in SQL. SELECT order_id picks the order number column. FROM orders tells us which table to use. Hold on tight and try it.”

**Try it** “Show all the order numbers in the orders table. Enter your query and tap Run query.”

*If the table name is wrong in either introductory lesson, show “The table is called orders. Check the name after FROM.” Keep the SQL error below the hint. For a syntax error, use the editor’s diagnostic.*

**If the heading is missing** “Check the heading above 101. The column is called order_id, including the underscore.”

**If the same constant was returned four times** “You got the same number four times. Use the column name order_id after SELECT to get each order’s own number.”

**If only one number was returned** “You got one number. We need all four. Select order_id from the orders table without limiting the rows.”

**On success** Show 101, 104, 102 and 103 in the result, in the order actually returned. Tamsin sets one finger against the rope. The player feels the line take the strain. Return to M-04.

## L2 • Odalys, before the interruption

**Odalys, if new to this** “A query is an instruction you write in SQL. Put the column name after SELECT and the table name after FROM.”

**Odalys** “We’ll use a practice table called orders. Each row represents one order. Each column tells you something about it. For example, customer 8 placed order 101 on February 8. The total was 125.”

Leave all four rows visible. Demonstrate the push and show the example before asking about the largest order.

**Odalys** “Watch what happens when I push the dummy with two fingers. It barely moves.”

The canvas dents under two fingers and springs back.

**Odalys** “Now I’ll run this query and push again with the same two fingers. Watch how far the dummy turns.”

She runs it. The same two fingers turn the dummy a quarter circle. She holds it still by the peg until the player has stepped clear of its return.

**Odalys** “Which order had the highest total? Choose its order number.”

**If correct** “That’s right. Order 104 had a total of 850.”

**Otherwise** “Find the largest number in the order_total column. Then look for the order number in the same row.”

**Odalys** “Your turn. Change the query so it gives you the date of each order. Which column would you use?”

**Right** “That’s right. You want order_date. We’re using the same table, so you only need to change what comes after SELECT.”

**Wrong** “Look for the column that contains a year, a month and a day.”

**Independent prompt** “Show the date of every order in the orders table.” **Odalys** “Check the spelling of the column and table names. You can edit your query and try again.” “Select just the order_date column from orders. You should get four dates.”

When the learner returns all four dates alone in any order, the dummy rocks a little. Only the main character’s first M-05 assignment with Odalys at Tallyport goes to M-06. All other attempts, including support and repeat sessions, return to practice without the incident or extra story payment. The basic task succeeded. Confirm that the dates are right before asking for another push. Do not attach the subsequent event to a wrong answer, speed, hint use or a perfect streak.

## P-SQL • Inside M-06 only

The editor is gone. The form runs across the underside of the table, backwards to Odalys, then up the grain of the upright. No Run, score or request for the player to type it. At the last line the unconnected row lights on its own.

```sql
WITH RECURSIVE
  offices(point, parent, receipt) AS (
    VALUES ('HQ', NULL, 101), ('West', 'HQ', 102),
           ('Portland', 'West', 103), ('East', NULL, 104)
  ),
  tree(point, depth, path) AS (
    SELECT point, 0, '/' || point || '/'
    FROM offices WHERE point = 'HQ'
    UNION ALL
    SELECT r.point, p.depth + 1, p.path || r.point || '/'
    FROM tree AS p JOIN offices AS r ON r.parent = p.point
    WHERE instr(p.path, '/' || r.point || '/') = 0
  ),
  loads AS (
    SELECT r.point, p.depth, o.order_total AS sales,
           CASE WHEN p.point IS NULL THEN 1 ELSE 0 END AS alone
    FROM offices AS r
    JOIN orders AS o ON o.order_id = r.receipt
    LEFT JOIN tree AS p ON p.point = r.point
  )
SELECT point, COALESCE(depth, -1) AS level,
       SUM(sales) OVER (
         ORDER BY alone, depth, point ROWS UNBOUNDED PRECEDING
       ) AS running_sales
FROM loads
ORDER BY alone, depth, point
```

*For the reader.* The regional hierarchy reaches HQ, West and Portland. The outer join retains East. The four running sales totals are 125, 445, 520 and 1370.

**On reopening the memory, early** **You** “I remember the peg hitting the door. I couldn’t read the whole query before it disappeared.”

**After Fourth Mark, if inspected** **Study this part** opens Fourth Circle practice on joins. **You** “Now I see why that last office was there. A `LEFT JOIN` keeps every row from the first table, even when there’s no match in the second.”

**After Seventh Mark, if inspected** **Study this part** opens the Seventh Circle notes on running totals and ranking. **You** “The last column adds up the sales as it goes. Now I can see how much each office added.” The four result rows appear below the query. **Local exercise** returns to practice for this town.

## L3 • The second dummy and the first day

In the practice menu, **Choosing columns** opens the exercise on order totals. The main character can use it after hearing the invitation. Other household members can use it independently. **All columns** opens the second exercise. Neither exercise repeats the accident. The block and outing exchanges below are script references. The guided outing uses the available lines for the player’s current step. Keep Reid’s introduction for the nursery itself.

**Odalys** “Try tipping the block. As soon as it starts to move, lift your hand.”

**Task** “Show the total for each order in the `orders` table.” **Example** `SELECT order_total FROM orders`. **Retry** “Look for the column that shows how much each order cost. The first amount is 125.” **Result** The block tips. The player catches it. **Odalys** “You stopped as soon as the block moved. Would you like to try again?”

- **Keep practising** (all columns task) “Try `SELECT * FROM orders`. The star means you want every column. See if you can tip the block just as far as you did before.” The exercise asks “Show every column in the orders table.” On retry, “Use `*` after SELECT to get all the columns.” “You can put the block back on the shelf when you’re done.”
- **Learn a technique** “Open the Technique Book and choose a move you’d like to try. Let me know when you’re ready.” Offer the free local lesson. A known move opens practice. If skill is short, show the actual skill, current amount and required value before asking the player to equip it.
- **Take a walk** “Tamsin’s down by the water. I’ll leave the block here in case you want to practise later.”

**Optional guided shore loop** after hearing the invitation in M-07, even if deferred. At any step **Leave the guide** keeps earned items and returns to free play. A pending hunt never delays a tournament. Use only simple single-column selections from the orders table for this hunt.

**Tamsin** “Three gulls are tearing the packing out of that crate. Can you help me get rid of them?”

- **You** “Sure. What should I do?” **Tamsin** “Get close to a gull and choose an action that’s ready. When the editor opens, you’ll have time to write your query. If the gulls get too close, you can run.”
- **You** “I’d rather skip the fighting for now.” **Tamsin** “That’s fine. Reid’s at the nursery if you’d like to try something else.” Offer **Find Reid** or **Explore**.

**First recovery** “Move away from the gulls before you use Recover. They can still attack you.” **After a retreat** “You’ve beaten [number] out of three so far. We can go back to the crate whenever you’re ready.” **Three victories** “That’s all three. Thanks for your help!”

**Bag** “Here’s your new weapon. Select [weapon] in your Bag and choose Equip. You can sell your old weapon at the stall if you like.” If the old weapon has been stored, sold or kept, offer **Continue**. The guide never sells on the player’s behalf.

**Reid Wagner** “Hi! I’m Reid. Tamsin said you might stop by. I’d love to show you what we do at the nursery. What would you like to try first?” Show the actual available nursery activities. **After one** “Come back anytime! There’s plenty more I can show you. You’ll find Tamsin down by the water.”

**Tamsin** “You can practise in the cellar under the harbour. If you’d rather fight another person, try the ring.” **Track the first cellar seal** · **Show the board** · **Head out alone**. Use the current berth after a long absence and direct the board shortcut to the eligible town, Hesper if the invitation is open, or an exhibition once qualified play is complete. Tracking neither earns nor requires a victory.

## L4 • The long bench

Each town opens a short Northline assignment. The notes use the same tables as the exercise. Choose **Review the basics** for earlier practice or **Local exercise** to return. The Ledger keeps the full lessons and independent practice separate.

### First Circle • Tallyport

**Davy Pruitt** “Plan the order first. In this practice table, ORDER BY Quantity puts the smallest lines at the top.” `SELECT Quantity FROM [Sales Line] ORDER BY Quantity`

**Ines Marlowe** “Try LIMIT 2. Now try 3. How many rows did you get each time?” `SELECT Quantity FROM [Sales Line] ORDER BY Quantity LIMIT 2`

**Bo Kettering** “What if the quantities match? Give ORDER BY a second column, then a third. That way you can tell exactly which line comes first.” `SELECT Quantity, [Document No.], [Line No.] FROM [Sales Line] ORDER BY Quantity, [Document No.], [Line No.]`

**Try** “Show the document number, line number and quantity for the 3 sales order lines with the lowest quantities. Break ties by document number, then line number, both ascending.” `SELECT [Document No.], [Line No.], Quantity FROM [Sales Line] ORDER BY Quantity, [Document No.], [Line No.] LIMIT 3`

**Retry** “Sort by quantity, then document and line number. Apply LIMIT last.” **Return** “Would you like another try?”

### Second Circle • Brackwater

**Fen Abbot** “How many different days do you see in this practice sample? SELECT the posting dates before you group them by month.” `SELECT [Posting Date] FROM [Sales Shipment Header]`

**Lew Cattail** “You can get the year and month together. Use strftime in your SELECT and give it the format and the date.” `SELECT strftime('%Y-%m',[Posting Date]) FROM [Sales Shipment Header]`

**Tad Mossop** “Look closely at the dates. Several shipments can go out on one day. DISTINCT keeps just one copy of each value you show.” `SELECT DISTINCT [Posting Date] FROM [Sales Shipment Header]`

**Try** “List the months when shipments were posted. Show each month once as YYYY-MM.” `SELECT DISTINCT strftime('%Y-%m', [Posting Date]) FROM [Sales Shipment Header]`

**Retry** “Format the posting date first, then keep distinct months.” **Return** “Would you like another try?”

### Third Circle • Haverly

**Clara Penn** “I like to check the total first. SUM adds up the units on all the credit lines in this practice sample.” `SELECT SUM(Quantity) FROM [Sales Cr.Memo Line]`

**Ambrose Tull** “I split the lines up by location. GROUP BY gives me one total for each one.” `SELECT [Location Code], SUM(Quantity) FROM [Sales Cr.Memo Line] GROUP BY [Location Code]`

**Polly Fairweather** “I’ll check the smaller totals. HAVING lets us choose which groups to keep once we’ve added everything up.” `SELECT [Location Code] FROM [Sales Cr.Memo Line] GROUP BY [Location Code] HAVING SUM(Quantity)<18`

**Try** “Show the location code and total quantity for sales credit memo lines at each location. Include only locations with a total of at least 3 units.” `SELECT [Location Code], SUM(Quantity) FROM [Sales Cr.Memo Line] GROUP BY [Location Code] HAVING SUM(Quantity)>=3`

**Retry** “Check the threshold against the total for each group.” **Return** “Would you like another try?”

### Fourth Circle • Four Fords

**Hob Wheatley** “Let’s agree on which number to use. In these practice tables, the item number is No. on both sides of the JOIN.” `SELECT i.[No.], l.[Document No.] FROM Item i JOIN [Purch. Rcpt. Line] l ON i.[No.]=l.[No.]`

**Rosa Benn** “An item might never have arrived. A LEFT JOIN keeps it in the list even when we can’t find a receipt.” `SELECT i.Description, l.[Document No.] FROM Item i LEFT JOIN [Purch. Rcpt. Line] l ON i.[No.]=l.[No.]`

**Jory Long** “Check the receipt’s document number. If there’s no matching receipt, you’ll see NULL there.”

**Try** “Match the full item list to receipt lines, keeping items without a match. List only the unmatched item numbers.” `SELECT i.[No.] FROM Item i LEFT JOIN [Purch. Rcpt. Line] l ON l.[No.]=i.[No.] WHERE l.[Document No.] IS NULL`

**Retry** “Keep every item, then check for a missing document number.” **Return** “Would you like another try?”

### Fifth Circle • Cinderwick

**Cass Ferrow** “Pick one item from the practice list. Look for its number on a purchase invoice. EXISTS tells you whether you found a match.” `SELECT i.[No.] FROM Item i WHERE EXISTS (SELECT 1 FROM [Purch. Inv. Line] l WHERE l.[No.]=i.[No.])`

**Dunstan Cole** “Here’s how I find the lines from SEA. Inside Cass’s subquery, add that condition with AND so the same line has to match both tests.” `SELECT [No.] FROM [Purch. Inv. Line] WHERE [Location Code]='SEA'`

**Kit Spindle** “As soon as you find one matching line, you can stop looking. NOT EXISTS keeps the items where that search comes up empty.”

**Try** “For each item, check whether any purchase invoice lines at ‘SEA’ include it. List the item number and description only if none do.” `SELECT i.[No.], i.Description FROM Item i WHERE NOT EXISTS (SELECT 1 FROM [Purch. Inv. Line] l WHERE l.[No.]=i.[No.] AND l.[Location Code]='SEA')`

**Retry** “Look for a match on both item and location inside NOT EXISTS.” **Return** “Would you like another try?”

### Sixth Circle • Kell

**Lorne Vey** “I’d break this practice report into two counts. Start with the purchases. WITH gives that first result a name.” `WITH purchases AS (SELECT COUNT(*) AS n FROM [Purchase Line]) SELECT n FROM purchases`

**Silla Grey** “Check the invoices separately. If you JOIN the raw lines by location, one purchase could match dozens of sales.” `SELECT [Location Code], COUNT(*) FROM [Sales Invoice Line] GROUP BY [Location Code]`

**Ash Mott** “I call my two counts purchases and sales. Once each has one row per location, an INNER JOIN gives me the places they share.”

**Try** “Count purchase order lines and sales invoice lines by location in separate named steps. Include only locations with both. Show the location code, purchase order line count and sales invoice line count.” `WITH a AS (SELECT [Location Code], COUNT(*) AS n FROM [Purchase Line] GROUP BY [Location Code]), b AS (SELECT [Location Code], COUNT(*) AS n FROM [Sales Invoice Line] GROUP BY [Location Code]) SELECT a.[Location Code], a.n, b.n FROM a JOIN b ON a.[Location Code]=b.[Location Code]`

**Retry** “Count each source by location before joining the results.” **Return** “Would you like another try?”

### Seventh Circle • Highwatch

**Britta Lund** “Here’s a practice ranking. If two lines tie for third, is the next one fourth or fifth? RANK puts it fifth.” `SELECT Quantity, RANK() OVER (ORDER BY Quantity) FROM [Purch. Inv. Line]`

**Ivo Strand** “Check which end you started from. DESC puts the biggest quantity first.” `SELECT Quantity FROM [Purch. Inv. Line] ORDER BY Quantity DESC`

**Tilde Rask** “See how the running total grows with each line? SUM keeps adding. For a ranking, use RANK instead and order by quantity alone so ties stay together.” `SELECT SUM(Quantity) OVER (ORDER BY [Document No.], [Line No.] ROWS UNBOUNDED PRECEDING) FROM [Purch. Inv. Line]`

**Try** “Rank purchase invoice lines by quantity, highest first. Give ties the same rank, leaving gaps. Show the document number, line number and rank.” `SELECT [Document No.], [Line No.], RANK() OVER (ORDER BY Quantity DESC) FROM [Purch. Inv. Line]`

**Retry** “Use RANK with only the quantity inside the window order.” **Return** “Would you like another try?”

### Eighth Circle • Aldermoot

**Bryn Okoro** “How do we find the row to change? Let’s check the ID on the practice copy first.” `SELECT * FROM orders_review WHERE id=1`

**Edmund Sallow** “Check the WHERE clause before you change anything. Does it pick out just one row?” `SELECT COUNT(*) FROM orders_review WHERE id=1`

**Lavinia Stroud** “You can set two columns with one UPDATE. Use a comma between the changes.” `UPDATE orders_review SET units=units+1, status='new' WHERE id=2`

**Percy Nib** “I like a rehearsal. BEGIN starts the transaction and ROLLBACK undoes it. When you want to keep your changes, finish with COMMIT.” `BEGIN; UPDATE orders_review SET units=0 WHERE id=1; ROLLBACK;`

**Try** “In the orders_review practice table, add 2 units to ID 1 and set its status to ‘closed’. Make both changes in one transaction and commit it.” `BEGIN; UPDATE orders_review SET units=units+2,status='closed' WHERE id=1; COMMIT`

**Retry** “Start a transaction, change only ID 1 and commit.” **Return** “Would you like another try?”

### L5 • Leaving a lesson

**Teacher, if new** “Take your time. We can finish this when you get back.” **Return after an interruption** “Would you like to continue with [concept]?” **Save draft** saves the query for this exercise. **Leave** closes the screen. Reopening the exercise restores the saved draft. **Try again** starts a passed exercise over without replaying the accident. The specialist drills keep their own tables and feedback.
