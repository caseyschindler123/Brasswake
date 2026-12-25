# The practice rooms

*Teaching script • L.* Insert the first three pieces where cued in [the main scenes](MAIN.md). These scenes use the same four orders the player works on at the start. The extra demonstration of links belongs to the one incident. All other practice uses a fresh copy. Never address the learner by a class they have not chosen.

## L1 • Tamsin, on deck

Tamsin puts a page under the loose end of the line. The page has four rows. Keep it beside the editor. Repeat the heading when it scrolls.

| order_id | customer_id | order_total | order_date |
|---:|---:|---:|---|
| 101 | 8 | 125 | 2026-02-08 |
| 104 | 9 | 850 | 2026-02-04 |
| 102 | 8 | 320 | 2026-02-13 |
| 103 | 7 | 75 | 2026-02-10 |

**Tamsin** “These are copies of orders. I learned with a list of sails and then somebody spilt the lamp. Would you read me the first receipt number?”

**You** “A hundred and one.”

**Tamsin** “Right. The heading over it is `order_id`. If I need all the numbers underneath that heading, I write this.”

**Worked example** `SELECT order_id FROM orders`

**Tamsin** “The whole thing is a query. `SELECT` says what I want and `FROM` says where to look. The table’s called `orders`. You take the line. I’ll show you what happens when we run it.”

**Try it** “Show every receipt number in `orders`. Tap Run when you’re ready.” **Use the example** fills the editor. The player still chooses **Run**.

**If the heading is missing** “Look just above the 101. You need the whole name, little line in the middle and all.”

**If the same constant was returned four times** “You’ve given me the same number four times. Use the heading so each order can tell us its own number.”

**If only one number was returned** “I need one number from each row. Try the example and leave the table name in.”

**On success** Show 101, 104, 102 and 103 in the result, in the order actually returned. Tamsin sets one finger against the rope. The player feels the line take the strain. Return to M-04.

## L2 • Odalys, before the interruption

**Odalys, if new to this** “A query is a question you write down. Put what you want after `SELECT` and the name of the table after `FROM`. I’ll show you one.”

**Odalys** “This is a table. You could put a finger down the column of totals and see what everybody spent. Lay your hand across a row and you’ve got one whole purchase.”

She covers the first row with a slip of paper.

**Odalys** “Point to the order with the biggest total.”

**If correct** “Eight hundred and fifty. Slide your finger over to the start of the row. That’s receipt 104.”

**Otherwise** “You’re looking for the largest number under `order_total`. I’ll take the paper off so you can see all four.” Return to the same table.

**Odalys** “Watch the far shoulder of the dummy. I’m going to push it like this.”

The canvas dents under two fingers and springs back.

**Odalys** “Now I’ll ask for the receipt numbers before I push. I write `SELECT order_id FROM orders`. That gives me one column, four numbers. Look at my hand.”

She runs it. The same two fingers turn the dummy a quarter circle. She holds it still by the peg until the player has stepped clear of its return.

**Odalys** “Your turn. Let’s have the date of every purchase this time. Which heading would you use?”

**Right** “Yes, `order_date`. Put it where I had `order_id` and keep the same table.”

**Wrong** “Which column has a year, a month and a day together? You can touch a date to see the name above it.” Offer **Show the heading**.

**Independent prompt** “Show the date of every purchase in `orders`.” Example on request, `SELECT order_date FROM orders`. If the answer cannot run, keep the draft. **Odalys** “Have a look at the words on either side of the red mark. You can change just that part.” If the result includes extra columns, “Keep just the date after `SELECT`. Leave the part after `FROM` as it is.”

When the learner returns all four dates alone in any order, the dummy rocks a little. Only the main character’s first M-05 assignment with Odalys at Tallyport goes to M-06. All other attempts, including support and repeat sessions, return to practice without the incident or extra story payment. The basic task succeeded. “Nice try” describes the strike. Do not attach the subsequent event to a wrong answer, speed, hint use or a perfect streak.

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

**Optional guided shore loop** after hearing the invitation in M-07, even if deferred. At any step **Leave the guide** keeps earned items and returns to free play. A pending hunt never delays a meeting. Use only simple single-column selections from the orders table for this hunt.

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

**Davy Pruitt** “The carts arrive in no particular order. Before I give the list to the foreman, I use `ORDER BY` to sort it by order number.” `SELECT order_id FROM orders ORDER BY order_id`

**Ines Marlowe** “I only have time to check the two largest orders. `DESC` puts the highest totals first, and `LIMIT 2` gives me just the first two rows.” `SELECT order_total FROM orders ORDER BY order_total DESC LIMIT 2`

**Bo Kettering** “Customer 8 placed two orders. I only want to send one invitation per customer, so I use `DISTINCT` to get each customer number once.” `SELECT DISTINCT customer_id FROM orders`

**Try** “Find the two smallest order numbers and list the smaller one first.” `SELECT order_id FROM orders ORDER BY order_id LIMIT 2` → 101, 102. **Retry** “Use `ORDER BY` to sort the order numbers before you use `LIMIT` to take the first two.” **Return** “Would you like to practise sorting orders?”

### Second Circle • Brackwater

**Fen Abbot** “We send large orders on a separate boat. I use `WHERE` to find orders that meet my conditions. `AND` means both conditions must be true. With `OR`, either one is enough.” `SELECT order_id FROM orders WHERE order_total > 300 AND customer_id = 8`

**Lew Cattail** “I’m delivering to customers 7 and 9. I use `IN` to check a list of customer numbers and `BETWEEN` to check a range of totals. The range includes both 75 and 850.” `SELECT order_id FROM orders WHERE customer_id IN (7, 9) AND order_total BETWEEN 75 AND 850`

**Tad Mossop** “I know the order was placed between February 10 and 19. I use `LIKE` to match a pattern. The percent sign (`%`) can stand for any number of characters. Here it matches the last digit of the date. I use `IS NULL` to check for missing dates.” `SELECT order_id FROM orders WHERE order_date LIKE '2026-02-1%' OR order_date IS NULL`

**Try** “Which orders did customer 8 place for less than 200? Show just the order numbers.” `SELECT order_id FROM orders WHERE customer_id = 8 AND order_total < 200` → 101. **Retry** “Check the customer number and the order total together. Use `AND` so both conditions apply to each order.” **Return** “Which orders do you need to find?”

### Third Circle • Haverly

**Clara Penn** “I need to check our sales. `COUNT(*)` counts the orders, `SUM` adds up the totals and `AVG` gives me the average order total.” `SELECT COUNT(*), SUM(order_total), AVG(order_total) FROM orders`

**Ambrose Tull** “I’m preparing one bill per customer. With `GROUP BY customer_id`, I can use `SUM` to get a separate total for each person.” `SELECT customer_id, SUM(order_total) FROM orders GROUP BY customer_id`

**Polly Fairweather** “I want to know which customers ordered more than once. After I group the orders by customer, `HAVING` lets me keep only the groups with more than one order.” `SELECT customer_id FROM orders GROUP BY customer_id HAVING COUNT(*) > 1`

**Try** “Show each customer number and how many orders that customer placed. Sort by customer number, lowest first.” `SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id ORDER BY customer_id` → (7, 1), (8, 2), (9, 1). **Retry** “If you got a single count of four, you counted all the orders together. Group them by customer number first.” **Return** “Would you like to work out another total?”

### Fourth Circle • Four Fords

The `boarding` table lists the part of the boat assigned to each order. Its columns are `order_id` and `berth`. It holds (101, 'Bow'), (103, 'Stern'), (104, 'Bow'). The three teachers set it beside the familiar four orders. There is room for more than one parcel in a berth.

**Hob Wheatley** “I need to know where we put each order on the boat. `JOIN` matches rows from the `orders` and `boarding` tables by order number. I use `AS` to give the tables shorter names, `o` and `b`.” `SELECT o.order_id, b.berth FROM orders AS o JOIN boarding AS b ON b.order_id = o.order_id`

**Rosa Benn** “I need a list of every order. A `LEFT JOIN` keeps all the orders, even if we haven’t assigned a berth yet. You’ll see `NULL` for the missing berth.” `SELECT o.order_id, b.berth FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id`

**Jory Long** “I want to find pairs of orders from the same customer. I join the `orders` table to itself using two names, `a` and `b`. I put the lower order number first so I only get each pair once.” `SELECT a.order_id, b.order_id FROM orders AS a JOIN orders AS b ON a.customer_id = b.customer_id AND a.order_id < b.order_id`

**Try** “Find the orders missing from the `boarding` table and show their order numbers.” `SELECT o.order_id FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id WHERE b.order_id IS NULL` → 102. **Retry** “Start with a `LEFT JOIN` so you keep all the orders. Then look for rows where the order number from the `boarding` table is `NULL`.” **Return** “Which two tables do you want to join?”

### Fifth Circle • Cinderwick

**Cass Ferrow** “In this example, I send two people to carry orders over 320. I use `CASE` to choose the label. In the second example, `COALESCE` returns the first value that isn’t `NULL`, so a missing berth shows up as ‘Waiting’.” `SELECT order_id, CASE WHEN order_total > 320 THEN 'Pair' ELSE 'One' END FROM orders` and `SELECT o.order_id, COALESCE(b.berth, 'Waiting') FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id ORDER BY o.order_id`

**Dunstan Cole** “I can only fit three letters on a tag. `substr(berth, 1, 3)` gives me the first three letters of the berth. In the second example, `ROUND` gives me the average order total to one decimal place.” `SELECT substr(berth, 1, 3) FROM boarding` and `SELECT ROUND(AVG(order_total), 1) FROM orders`

**Kit Spindle** “We deliver the day after an order comes in. I use `date` with `'+1 day'` to get the delivery date, even at the end of a month.” `SELECT order_id, date(order_date, '+1 day') FROM orders`

**Try** “Show each order number and label it ‘Pair’ if the total is 320 or more, or ‘One’ if it’s less. Sort by order number, lowest first.” `SELECT order_id, CASE WHEN order_total >= 320 THEN 'Pair' ELSE 'One' END FROM orders ORDER BY order_id` → (101, One), (102, Pair), (103, One), (104, Pair). **Retry** “For this task, an order of exactly 320 needs two people too. Use `>=` to include it.” **Return** “Would you like to practise making labels?”

### Sixth Circle • Kell

**Lorne Vey** “We need a list of orders that cost more than average. I use a query inside another query, called a subquery. The inner query finds the average. The outer one compares each order total with it.” `SELECT order_id FROM orders WHERE order_total > (SELECT AVG(order_total) FROM orders)`

**Silla Grey** “To find out which orders are on the boat, I check for each order number in the `boarding` table. `EXISTS` is true if the subquery finds at least one match.” `SELECT o.order_id FROM orders AS o WHERE EXISTS (SELECT 1 FROM boarding AS b WHERE b.order_id = o.order_id)`

**Ash Mott** “I like to name each step of a long query. Here I use `WITH` to give the first result a name, `sizes`. I can use `sizes` like a table for the rest of the query.” `WITH sizes AS (SELECT AVG(order_total) AS mean FROM orders) SELECT mean FROM sizes`

**Try** “Use `WITH` to calculate the average order total. Find the orders below that average and list their order numbers from lowest to highest.” `WITH sizes AS (SELECT AVG(order_total) AS mean FROM orders) SELECT order_id FROM orders WHERE order_total < (SELECT mean FROM sizes) ORDER BY order_id` → 101, 102, 103. **Retry** “The average is 342.5. In your `WHERE` condition, compare each order total with the average from the table you named.” **Return** “Would you like to work through a longer query together?”

### Seventh Circle • Highwatch

**Britta Lund** “I want to rank the orders by total. `OVER` lets me compare the rows and still show each order. If two orders tie for first, `RANK` gives the next one third place and `DENSE_RANK` gives it second. `ROW_NUMBER` gives every order a different number.” `SELECT order_id, RANK() OVER (ORDER BY order_total DESC) FROM orders`

**Ivo Strand** “I need to see each customer’s total beside every order they placed. `PARTITION BY customer_id` tells `SUM` to add up each customer’s orders separately.” `SELECT order_id, SUM(order_total) OVER (PARTITION BY customer_id) FROM orders`

**Tilde Rask** “I want to compare each order with the previous one. `LAG` gives me the total from the row before it when I sort by order number. The first row has no previous order, so it gets `NULL`.” `SELECT order_id, LAG(order_total) OVER (ORDER BY order_id) FROM orders ORDER BY order_id`

**Try** “List the order numbers from lowest to highest. Beside each one, show the running total of all orders up to and including that order.” **Show me** “Inside `OVER`, sort by order number. `ROWS UNBOUNDED PRECEDING` includes every row from the first through the current one. The final `ORDER BY` sorts the results you see.” `SELECT order_id, SUM(order_total) OVER (ORDER BY order_id ROWS UNBOUNDED PRECEDING) FROM orders ORDER BY order_id` → (101, 125), (102, 445), (103, 520), (104, 1370). **Retry** “If every row shows 1370, you’ve added all four orders each time. Check that you have `ORDER BY order_id` inside `OVER`.” **Return** “Which orders would you like to compare?”

### Eighth Circle • Aldermoot

**Bryn Okoro** “We’ll use a fresh practice copy each time. You can try a change here without affecting the original records.” Each submission starts with a fresh practice copy. No edit ever affects a real sale, the draw, the household book or the closing choice.

**Edmund Sallow** “Use `INSERT` to add a row, `UPDATE` to change it and `DELETE` to remove it. Check your `WHERE` condition before you run `UPDATE` or `DELETE`. If you leave it out, you’ll affect every row.” Run one at a time in the same demonstration copy.

```sql
INSERT INTO boarding (order_id, berth) VALUES (102, 'Bow');
UPDATE boarding SET berth = 'Stern' WHERE order_id = 102;
DELETE FROM boarding WHERE order_id = 102;
```

**Lavinia Stroud** “Let’s make a list of seats and guests. We use `CREATE TABLE` to name the table and its columns. We’ll use `INTEGER` for seat numbers and `TEXT` for names.” `CREATE TABLE seats (seat INTEGER, guest TEXT)`

**Percy Nib** “I use `BEGIN` to start a transaction. I can then undo the changes with `ROLLBACK`. In the last example, `UNION` combines the order numbers from two lists and removes duplicates.” Show the two results of the transaction, then the combined list.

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
