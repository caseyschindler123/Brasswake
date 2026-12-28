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
  rig(point, parent, receipt) AS (
    VALUES ('foot', NULL, 101), ('brace', 'foot', 102),
           ('arm', 'brace', 103), ('loose', NULL, 104)
  ),
  pull(point, depth, path) AS (
    SELECT point, 0, '/' || point || '/'
    FROM rig WHERE point = 'foot'
    UNION ALL
    SELECT r.point, p.depth + 1, p.path || r.point || '/'
    FROM pull AS p JOIN rig AS r ON r.parent = p.point
    WHERE instr(p.path, '/' || r.point || '/') = 0
  ),
  loads AS (
    SELECT r.point, p.depth, o.order_total AS weight,
           CASE WHEN p.point IS NULL THEN 1 ELSE 0 END AS alone
    FROM rig AS r
    JOIN orders AS o ON o.order_id = r.receipt
    LEFT JOIN pull AS p ON p.point = r.point
  )
SELECT point, COALESCE(depth, -1) AS reach,
       SUM(weight) OVER (
         ORDER BY alone, depth, point ROWS UNBOUNDED PRECEDING
       ) AS strain
FROM loads
ORDER BY alone, depth, point
```

*For the reader.* The recursion reaches foot, brace and arm. The left join keeps loose. The resulting triples are (foot, 0, 125), (brace, 1, 445), (arm, 2, 520), (loose, −1, 1370). Let the physical event occur once, at the cut back to M-06. Ordinary SQL later on has ordinary, predictable effects. The player can inspect the remembered form without activating it. There is no hidden exercise in reproducing it.

**On reopening the memory, early** **You** “I remember the peg hitting the door. I couldn’t read the whole query before it disappeared.”

**After Fourth Mark, if inspected** **Study this part** opens Fourth Circle practice on joins. **You** “Now I see why the loose piece was there. A `LEFT JOIN` keeps every row from the first table, even when there’s no match in the second.”

**After Seventh Mark, if inspected** **Study this part** opens the Seventh Circle exercise on running totals. **You** “The last column adds up the weight as it goes. Now I can see how much each piece added.” The four result rows appear below the query. **Local exercise** returns to practice for this town.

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

The local practice screen shows the question and a fresh copy of the same four orders at every monastery. From the Fourth Circle on, the reference also includes the boarding table. These are independent exercises. **Show example** displays a sample answer. **Run query** checks the player’s work. Open **Lesson notes** above the reference tables for the teachers’ explanations and SQL examples. The task and its answer are separate from those examples. The draft stays in the editor when you open or close the notes. The **Return** lines below are alternate greetings in the manuscript.

**Review the basics** opens an earlier exercise without requiring a trip to the other town or a tournament win. **Local exercise** returns to the current town’s exercise.

### First Circle • Tallyport

**Davy Pruitt** “Look at the order numbers in the practice table. They start with 101, then jump to 104. `ORDER BY order_id` puts them in order from 101 to 104.” `SELECT order_id FROM orders ORDER BY order_id`

**Ines Marlowe** “I like to check the first two rows. `DESC` puts the highest totals first. `LIMIT 2` gives us just those two rows, 850 and 320.” `SELECT order_total FROM orders ORDER BY order_total DESC LIMIT 2`

**Bo Kettering** “See how customer 8 appears twice? When you select just `customer_id`, `DISTINCT` gives you each customer number once.” `SELECT DISTINCT customer_id FROM orders`

**Try** “Find the two smallest order numbers and list the smaller one first.” `SELECT order_id FROM orders ORDER BY order_id LIMIT 2` → 101, 102. **Retry** “Use `ORDER BY` to sort the order numbers before you use `LIMIT` to take the first two.” **Return** “Would you like to practise sorting orders?”

### Second Circle • Brackwater

**Fen Abbot** “In this practice table, look for customer 8’s orders over 300. `WHERE` filters the rows. `AND` means both conditions have to be true. With `OR`, either one is enough.” `SELECT order_id FROM orders WHERE order_total > 300 AND customer_id = 8`

**Lew Cattail** “`IN (7, 9)` matches either customer number. `BETWEEN 75 AND 850` includes both ends of the range. Look at the totals for orders 103 and 104.” `SELECT order_id FROM orders WHERE customer_id IN (7, 9) AND order_total BETWEEN 75 AND 850`

**Tad Mossop** “`LIKE` matches a pattern. In `2026-02-1%`, the percent sign can stand for any number of characters. Here it matches the last digit of the date. `IS NULL` also lets us check for a missing date.” `SELECT order_id FROM orders WHERE order_date LIKE '2026-02-1%' OR order_date IS NULL`

**Try** “Which orders did customer 8 place for less than 200? Show just the order numbers.” `SELECT order_id FROM orders WHERE customer_id = 8 AND order_total < 200` → 101. **Retry** “Check the customer number and the order total together. Use `AND` so both conditions apply to each order.” **Return** “Which orders do you need to find?”

### Third Circle • Haverly

**Clara Penn** “Try these three together on the practice table. `COUNT(*)` counts all four rows. `SUM` adds the totals to get 1,370. `AVG` gives you the average, 342.5.” `SELECT COUNT(*), SUM(order_total), AVG(order_total) FROM orders`

**Ambrose Tull** “`GROUP BY customer_id` puts both of customer 8’s orders in one group. `SUM` adds 125 and 320 to give you 445 for that customer.” `SELECT customer_id, SUM(order_total) FROM orders GROUP BY customer_id`

**Polly Fairweather** “Look at the groups now. `HAVING COUNT(*) > 1` keeps only the ones with more than one order. That leaves customer 8.” `SELECT customer_id FROM orders GROUP BY customer_id HAVING COUNT(*) > 1`

**Try** “Show each customer number and how many orders that customer placed. Sort by customer number, lowest first.” `SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id ORDER BY customer_id` → (7, 1), (8, 2), (9, 1). **Retry** “If you got a single count of four, you counted all the orders together. Group them by customer number first.” **Return** “Would you like to work out another total?”

### Fourth Circle • Four Fords

The `boarding` table lists the part of the boat assigned to each order. Its columns are `order_id` and `berth`. It holds (101, 'Bow'), (103, 'Stern'), (104, 'Bow'). The three teachers set it beside the familiar four orders. There is room for more than one parcel in a berth.

**Hob Wheatley** “These practice tables both have an `order_id` column. `JOIN` matches rows with the same order number. `AS` lets me call the tables o and b for short.” `SELECT o.order_id, b.berth FROM orders AS o JOIN boarding AS b ON b.order_id = o.order_id`

**Rosa Benn** “Watch what happens to order 102. It has no match in boarding. A `LEFT JOIN` keeps it in the result and shows `NULL` in the berth column.” `SELECT o.order_id, b.berth FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id`

**Jory Long** “You can `JOIN` a table to itself. I’ve called the two copies a and b. The customer numbers have to match. I put the smaller order number first so we get the pair 101 and 102 just once.” `SELECT a.order_id, b.order_id FROM orders AS a JOIN orders AS b ON a.customer_id = b.customer_id AND a.order_id < b.order_id`

**Try** “Find the orders missing from the `boarding` table and show their order numbers.” `SELECT o.order_id FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id WHERE b.order_id IS NULL` → 102. **Retry** “Start with a `LEFT JOIN` so you keep all the orders. Then look for rows where the order number from the `boarding` table is `NULL`.” **Return** “Which two tables do you want to join?”

### Fifth Circle • Cinderwick

**Cass Ferrow** “In this practice example, `CASE` gives totals over 320 the label ‘Pair’. The rest get ‘One’. In the second example, `COALESCE` uses the first value that isn’t `NULL`. A missing berth shows up as ‘Waiting’.” `SELECT order_id, CASE WHEN order_total > 320 THEN 'Pair' ELSE 'One' END FROM orders` and `SELECT o.order_id, COALESCE(b.berth, 'Waiting') FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id ORDER BY o.order_id`

**Dunstan Cole** “Try `substr(berth, 1, 3)` on ‘Stern’. You’ll get ‘Ste’, the first three letters. In the next example, `ROUND` gives the average to one decimal place.” `SELECT substr(berth, 1, 3) FROM boarding` and `SELECT ROUND(AVG(order_total), 1) FROM orders`

**Kit Spindle** “Try `date(order_date, '+1 day')` on February 8. You’ll get February 9. It works on the last day of the month too.” `SELECT order_id, date(order_date, '+1 day') FROM orders`

**Try** “Show each order number and label it ‘Pair’ if the total is 320 or more, or ‘One’ if it’s less. Sort by order number, lowest first.” `SELECT order_id, CASE WHEN order_total >= 320 THEN 'Pair' ELSE 'One' END FROM orders ORDER BY order_id` → (101, One), (102, Pair), (103, One), (104, Pair). **Retry** “For this exercise, the label for 320 is ‘Pair’ too. Use `>=` to include it.” **Return** “Would you like to practise making labels?”

### Sixth Circle • Kell

**Lorne Vey** “Let’s try a query inside another query. It’s called a subquery. The inner query uses `AVG` to find the average total in our practice table. The outer one keeps orders above that average.” `SELECT order_id FROM orders WHERE order_total > (SELECT AVG(order_total) FROM orders)`

**Silla Grey** “`EXISTS` is true if the subquery returns at least one row. Try order 102. There’s no matching row in boarding, so 102 drops out.” `SELECT o.order_id FROM orders AS o WHERE EXISTS (SELECT 1 FROM boarding AS b WHERE b.order_id = o.order_id)`

**Ash Mott** “I like to name each step of a long query. `WITH` lets me call the first result sizes. I can use sizes like a table in the rest of the query.” `WITH sizes AS (SELECT AVG(order_total) AS mean FROM orders) SELECT mean FROM sizes`

**Try** “Use `WITH` to calculate the average order total. Find the orders below that average and list their order numbers from lowest to highest.” `WITH sizes AS (SELECT AVG(order_total) AS mean FROM orders) SELECT order_id FROM orders WHERE order_total < (SELECT mean FROM sizes) ORDER BY order_id` → 101, 102, 103. **Retry** “The average is 342.5. In your `WHERE` condition, compare each order total with the average from the table you named.” **Return** “Would you like to work through a longer query together?”

### Seventh Circle • Highwatch

**Britta Lund** “Let’s rank the practice orders. `ORDER BY` inside `OVER` puts the highest total first for `RANK`. If two rows tie for first, `RANK` puts the next row third. `DENSE_RANK` puts it second. `ROW_NUMBER` gives each row a different number.” `SELECT order_id, RANK() OVER (ORDER BY order_total DESC) FROM orders`

**Ivo Strand** “`PARTITION BY customer_id` tells `SUM` to add each customer’s totals separately. Both rows for customer 8 stay in the result. Each shows 445.” `SELECT order_id, SUM(order_total) OVER (PARTITION BY customer_id) FROM orders`

**Tilde Rask** “After we sort by order number, `LAG` gives us the previous row’s total. Order 102 comes after 101, so it shows 125. The first row has no previous row, so it gets `NULL`.” `SELECT order_id, LAG(order_total) OVER (ORDER BY order_id) FROM orders ORDER BY order_id`

**Try** “List the order numbers from lowest to highest. Beside each one, show the running total of all orders up to and including that order.” **Show me** “Inside `OVER`, sort by order number. `ROWS UNBOUNDED PRECEDING` includes every row from the first through the current one. The final `ORDER BY` sorts the results you see.” `SELECT order_id, SUM(order_total) OVER (ORDER BY order_id ROWS UNBOUNDED PRECEDING) FROM orders ORDER BY order_id` → (101, 125), (102, 445), (103, 520), (104, 1370). **Retry** “If every row shows 1370, you’ve added all four orders each time. Check that you have `ORDER BY order_id` inside `OVER`.” **Return** “Which orders would you like to compare?”

### Eighth Circle • Aldermoot

**Bryn Okoro** “Here’s a fresh practice table. You can change any row in it. When you start the exercise again, you’ll get the original rows back.” Each submission starts with a fresh practice copy. No edit ever affects a real sale, the draw, the household book or the closing choice.

**Edmund Sallow** “Use `INSERT` to add a row, `UPDATE` to change it and `DELETE` to remove it. Check your `WHERE` condition before you run `UPDATE` or `DELETE`. If you leave it out, you’ll affect every row.” Run one at a time in the same demonstration copy.

```sql
INSERT INTO boarding (order_id, berth) VALUES (102, 'Bow');
UPDATE boarding SET berth = 'Stern' WHERE order_id = 102;
DELETE FROM boarding WHERE order_id = 102;
```

**Lavinia Stroud** “Let’s make a practice table called seats. `CREATE` `TABLE` lets you name the table and its columns. Use `INTEGER` for the seat number and `TEXT` for the guest’s name.” `CREATE TABLE seats (seat INTEGER, guest TEXT)`

**Percy Nib** “`BEGIN` starts a transaction. Here we delete a row, then undo the change with `ROLLBACK`. The count goes from two back to three. In the last example, `UNION` combines two sets of order numbers and removes duplicates.” Show the two results of the transaction, then the combined list.

```sql
BEGIN;
DELETE FROM boarding WHERE order_id = 101;
SELECT COUNT(*) FROM boarding;
ROLLBACK;
SELECT COUNT(*) FROM boarding;
SELECT order_id FROM orders UNION SELECT order_id FROM boarding;
```

**Try** “In the practice copy of the `boarding` table, change the berth for order 101 to ‘Stern’. Leave every other order where it is.” `UPDATE boarding SET berth = 'Stern' WHERE order_id = 101` → three rows, 101 Stern, 103 Stern, 104 Bow. **Retry** “The practice copy has been reset. Two orders are in ‘Bow’, so use `WHERE` to select order 101 by number.” **Return** “Would you like another practice copy?”

### L5 • Leaving a lesson

**Teacher, if new** “Take your time. We can finish this when you get back.” **Return after an interruption** “Would you like to continue with [concept]?” **Save draft** saves the query for this exercise. **Leave** closes the screen. Reopening the exercise restores the saved draft. **Try again** starts a passed exercise over without replaying the accident. The specialist drills keep their own tables and feedback.
