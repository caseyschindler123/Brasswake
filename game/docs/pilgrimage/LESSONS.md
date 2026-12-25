# The practice rooms

*Teaching script • planned • L.* Insert the first three pieces where cued in [the main scenes](MAIN.md). These scenes use the same four orders the player works on at the start. The extra demonstration of links belongs to the one incident. All other practice uses a fresh copy. Never address the learner by a class they have not chosen.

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

**On reopening the memory, early** **You** “I remember the sound of the peg hitting the door. Most of the writing went by too quickly.”

**After Fourth Mark, if inspected** Show the unmatched point highlighted across both lists, with **Explain the join** opening Rosa’s example. **You** “The left side keeps every point on the frame. Even the one that didn’t join.”

**After Seventh Mark, if inspected** Show the running sum one row at a time with **Explain the total** opening the Seventh Circle exercise. **You** “The last column’s a running total. I can follow the weight all the way down now.” **Trace the rows** reveals the four triples. **Close** returns to the previous page.

## L3 • The second dummy and the first day

After M-07 the room has a small practice block packed with straw. The player can return here freely. Never replay the accident. A supporting character starts here after the L2 demonstration using the plain task without the interruption.

**Odalys** “Let’s see how much pressure you need to tip this. You can lift your hand as soon as you see it move.”

**Task** “Show every purchase total in `orders`.” **Example** `SELECT order_total FROM orders`. **Retry** “The totals are the amounts people paid. That column has 125 at the top.” **Result** The block tips. The player catches it. **Odalys** “You stopped. I saw you do it. Would you like to have another go?”

- **Keep practising** “Try `SELECT * FROM orders`. The star gives you every column. See how much you can ask for and still make the same small movement.” A correct answer tips the block just as far. “There. You can put the block back on the shelf when you’re finished.”
- **Learn a technique** “Open the Technique Book. Choose the move you’re going to use and put it where you can reach it. I’ll wait.” Offer the free local lesson. A known move opens practice. If skill is short, show the actual skill, current amount and required value before asking the player to equip it.
- **Take a walk** “Tamsin’s down by the water. I’ll keep the block out for you.”

**Optional guided shore loop** after hearing the invitation in M-07, even if deferred. At any step **Leave the guide** keeps earned items and returns to free play. A pending hunt never delays a meeting. Use only simple single-column selections from the orders table for this hunt.

**Tamsin** “There are three gulls tearing up the packing on that crate. I was going to ask for a dog, but I thought I’d ask you first. Want to help?”

- **You** “Show me.” **Tamsin** “Go ahead and move. When you’re in reach, try a ready action. You’ll have time to write when the page opens. You can run if you need some room.”
- **You** “I’d like to leave the fighting for later.” **Tamsin** “I’ll get the dog. If you want to try some quieter work, Reid’s by the nursery.” Offer **Find Reid** or **Explore**.

**First recovery** “Give yourself a little space and use Recover. They won’t stand around waiting for you.” **After a retreat** “The crate’s still here. I’ve counted [number] so far.” **Three victories** “That’ll do. Have you ever seen so much straw come out of one box?”

**Bag** “I’ve got a [weapon] here for you. Tap it in your Bag and choose Equip. You can sell your old one at the stall if you’d like.” If the old weapon has been stored, sold or kept, offer **Continue**. The guide never sells on the player’s behalf.

**Reid Wagner** “Tamsin’s sent me somebody with two good hands. Take a look around. You can start with anything here that interests you.” Show the actual available nursery activities. **After one** “You can come back for the others whenever you like. She’ll be by the quay.”

**Tamsin** “There’s a practice cellar under the harbour if you’d like to give it a try. You can always find a bout at the ring, too.” **Track the first cellar seal** · **Show the board** · **Head out alone**. Use the current berth after a long absence and direct the board shortcut to the eligible town, Hesper if the invitation is open, or an exhibition once qualified play is complete. Tracking neither earns nor requires a victory.

## L4 • The long bench

Every monastery keeps copies of the same four orders, so a visitor can pick up a question in another town. Offer **Why would I need this?**, **Show me**, **Try it**, **Back to basics** and **Leave**. The first answer is the speaker’s reason. **Show me** displays that speaker’s form beside the source rows. **Try it** hides the example until requested and opens the independent question after the three speakers. All practices are untimed. The first visit supplies names. On return use the short invitation. Choosing an advanced lesson early opens the indicated earlier example on the same bench. No travel, mark, fee or secret is required.

**Back to basics** opens only the example and practice copy at any bench. It never starts the story, claims a reward or closes the assignment at Tallyport. It offers L2 for projection, Davy for ordering, Fen for filtering, Ambrose for grouping, Rosa for the two sheets and Ash for naming a query. Return directly to the unfinished question. Keep both reference sheets visible from the Fourth Circle on.

### First Circle • Tallyport

**Davy Pruitt** “I get the receipts in whatever order the carts come in. With `ORDER BY` I can lay them out in number order before the foreman arrives.” `SELECT order_id FROM orders ORDER BY order_id`

**Ines Marlowe** “Say I’ve got time to check two. I put the biggest first with `DESC`, then `LIMIT 2` stops after two rows.” `SELECT order_total FROM orders ORDER BY order_total DESC LIMIT 2`

**Bo Kettering** “Number eight’s been in twice. If I’m sending invitations I want that customer once. `DISTINCT` leaves out repeated results.” `SELECT DISTINCT customer_id FROM orders`

**Try** “Show the two smallest receipt numbers, smaller first.” `SELECT order_id FROM orders ORDER BY order_id LIMIT 2` → 101, 102. **Retry** “If you put the limit on without sorting first, you might get whichever two happen to be on top.” **Return** “Want to put another bundle in order?”

### Second Circle • Brackwater

**Fen Abbot** “We send the big orders on a separate boat. `WHERE` keeps the ones that pass a test. I can use `AND` to insist on both tests or `OR` to accept either.” `SELECT order_id FROM orders WHERE order_total > 300 AND customer_id = 8`

**Lew Cattail** “When I’m calling at two houses, I use `IN` for the list. `BETWEEN` includes both ends of a range.” `SELECT order_id FROM orders WHERE customer_id IN (7, 9) AND order_total BETWEEN 75 AND 850`

**Tad Mossop** “I’ve got a date I can only half remember. The percent sign in `LIKE` stands for the part I don’t know. If the date was never entered, I’d check `IS NULL` instead.” `SELECT order_id FROM orders WHERE order_date LIKE '2026-02-1%' OR order_date IS NULL`

**Try** “Show the receipt numbers for customer 8’s purchases under 200.” `SELECT order_id FROM orders WHERE customer_id = 8 AND order_total < 200` → 101. **Retry** “Both things must be true on the same row.” **Return** “Which ones are you looking for today?”

### Third Circle • Haverly

**Clara Penn** “I’m working out what a day like this is worth. `COUNT` tells me how many sales, `SUM` adds the money and `AVG` gives me the mean.” `SELECT COUNT(*), SUM(order_total), AVG(order_total) FROM orders`

**Ambrose Tull** “I owe each customer a receipt for their whole bundle. `GROUP BY` lets me add up each person’s orders separately.” `SELECT customer_id, SUM(order_total) FROM orders GROUP BY customer_id`

**Polly Fairweather** “I only need the ones who came back. `HAVING` lets me test the groups after I count.” `SELECT customer_id FROM orders GROUP BY customer_id HAVING COUNT(*) > 1`

**Try** “Show each customer number with its purchase count, lowest customer number first.” `SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id ORDER BY customer_id` → (7, 1), (8, 2), (9, 1). **Retry** “One count of four means all your rows are still in one group.” **Return** “Shall we add up a different column?”

### Fourth Circle • Four Fords

The ferry sheet is `boarding(order_id, berth)`. It holds (101, 'Bow'), (103, 'Stern'), (104, 'Bow'). The three teachers set it beside the familiar four orders. There is room for more than one parcel in a berth.

**Hob Wheatley** “If a parcel’s aboard, it has a berth. I use `JOIN` to put the two rows side by side wherever the receipt numbers agree. The short names `o` and `b` save my wrist.” `SELECT o.order_id, b.berth FROM orders AS o JOIN boarding AS b ON b.order_id = o.order_id`

**Rosa Benn** “My mother wants the whole list before she takes the cart away. With `LEFT JOIN`, an order with no berth still gets a line. The berth comes back as `NULL`.” `SELECT o.order_id, b.berth FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id`

**Jory Long** “To find two receipts for the same customer, give the same table two names. I put the smaller number on the left so the pair only turns up once.” `SELECT a.order_id, b.order_id FROM orders AS a JOIN orders AS b ON a.customer_id = b.customer_id AND a.order_id < b.order_id`

**Try** “Show the receipt number of each order without a berth record.” `SELECT o.order_id FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id WHERE b.order_id IS NULL` → 102. **Retry** “If your join dropped the missing one, there’s nothing left for the test to find.” **Return** “Which sheet would you like to start with?”

### Fifth Circle • Cinderwick

**Cass Ferrow** “We send a second carrier for a big order. `CASE` lets me mark the ones over 320. `COALESCE` takes the first value it can find that isn’t null, so I can give a missing berth a label.” `SELECT order_id, CASE WHEN order_total > 320 THEN 'Pair' ELSE 'One' END FROM orders` and `SELECT o.order_id, COALESCE(b.berth, 'Waiting') FROM orders AS o LEFT JOIN boarding AS b ON b.order_id = o.order_id ORDER BY o.order_id`

**Dunstan Cole** “A small tag will take the first three letters. `substr` lets me start at the first letter and take three. `ROUND` lets me fit a price on the back.” `SELECT substr(berth, 1, 3) FROM boarding` and `SELECT ROUND(AVG(order_total), 1) FROM orders`

**Kit Spindle** “If you need the day after a sale, pass the date and the change to `date`. It even turns the month for you.” `SELECT order_id, date(order_date, '+1 day') FROM orders`

**Try** “Show each receipt number and label it ‘Pair’ at 320 or more, ‘One’ otherwise. Put the receipts in number order.” `SELECT order_id, CASE WHEN order_total >= 320 THEN 'Pair' ELSE 'One' END FROM orders ORDER BY order_id` → (101, One), (102, Pair), (103, One), (104, Pair). **Retry** “The order for exactly 320 needs two carriers too.” **Return** “Need any tags made?”

### Sixth Circle • Kell

**Lorne Vey** “Our cutter wants the orders above average. A query inside the test gives me the average without my copying it over.” `SELECT order_id FROM orders WHERE order_total > (SELECT AVG(order_total) FROM orders)`

**Silla Grey** “I’m just checking whether a parcel got aboard. `EXISTS` is true as soon as the question inside it finds one match.” `SELECT o.order_id FROM orders AS o WHERE EXISTS (SELECT 1 FROM boarding AS b WHERE b.order_id = o.order_id)`

**Ash Mott** “I can read my own work better if I name the steps. `WITH` gives the little table a name for as long as the query lasts.” `WITH sizes AS (SELECT AVG(order_total) AS mean FROM orders) SELECT mean FROM sizes`

**Try** “Use `WITH` to name the average, then show the receipt numbers below that average in number order.” `WITH sizes AS (SELECT AVG(order_total) AS mean FROM orders) SELECT order_id FROM orders WHERE order_total < (SELECT mean FROM sizes) ORDER BY order_id` → 101, 102, 103. **Retry** “The mean is 342.5. Read the named table again inside the test.” **Return** “Do you want to take a long form apart?”

### Seventh Circle • Highwatch

**Britta Lund** “Two people can finish together. With `OVER` I can rank each result and still see the rows. `RANK` leaves a gap after a tie, `DENSE_RANK` closes it and `ROW_NUMBER` gives everybody a different number.” `SELECT order_id, RANK() OVER (ORDER BY order_total DESC) FROM orders`

**Ivo Strand** “I want the total for one customer beside each of their orders. `PARTITION BY` starts the sum again when the customer changes.” `SELECT order_id, SUM(order_total) OVER (PARTITION BY customer_id) FROM orders`

**Tilde Rask** “To compare a sale with the one before it, `LAG` looks back one place in the order you give it. If there’s no earlier row, you’ll see a blank.” `SELECT order_id, LAG(order_total) OVER (ORDER BY order_id) FROM orders ORDER BY order_id`

**Try** “Show each receipt number and the running amount spent up to and including it, in receipt number order.” **Show me** “Put the rows in order inside `OVER` and include every row from the start through this one with `ROWS UNBOUNDED PRECEDING`. The last `ORDER BY` sets the order you see.” `SELECT order_id, SUM(order_total) OVER (ORDER BY order_id ROWS UNBOUNDED PRECEDING) FROM orders ORDER BY order_id` → (101, 125), (102, 445), (103, 520), (104, 1370). **Retry** “If every line says 1370, give the sum an order inside the window.” **Return** “Which two rows shall we compare?”

### Eighth Circle • Aldermoot

**Bryn Okoro** “Here’s a fresh copy. I’ll keep the originals in the cupboard. If you’re worried you’ve done something dreadful, open the cupboard and count them.” Each exercise resets. Show the affected rows and let the player restore the copy. No edit ever affects a real sale, the draw, the household book or the closing choice.

**Edmund Sallow** “I use `INSERT` to add a line, `UPDATE` to change it and `DELETE` to take it out. Read the test aloud before you run either of the last two. It’s easy to leave it off and change everybody’s.” Run one at a time in the same demonstration copy.

```sql
INSERT INTO boarding (order_id, berth) VALUES (102, 'Bow');
UPDATE boarding SET berth = 'Stern' WHERE order_id = 102;
DELETE FROM boarding WHERE order_id = 102;
```

**Lavinia Stroud** “Design the thing you wish somebody had handed you. `CREATE TABLE` gives it a name, column names and a kind of value for each one. I’ll start us a list of spare seats.” `CREATE TABLE seats (seat INTEGER, guest TEXT)`

**Percy Nib** “I’m very fond of `ROLLBACK`. You can try a change inside a transaction and take the whole thing back. And if you need all the different numbers on two lists, `UNION` makes one list without repeats.” Show the two results of the transaction, then the combined list.

```sql
BEGIN;
DELETE FROM boarding WHERE order_id = 101;
SELECT COUNT(*) FROM boarding;
ROLLBACK;
SELECT COUNT(*) FROM boarding;
SELECT order_id FROM orders UNION SELECT order_id FROM boarding;
```

**Try** “In a fresh copy, move only receipt 101 to the Stern. Check the other Bow parcel stayed put.” `UPDATE boarding SET berth = 'Stern' WHERE order_id = 101` → three rows, 101 Stern, 103 Stern, 104 Bow. **Retry** “I’ve reset the copy. Test the receipt number. Two parcels started in the bow.” **Return** “Would you like a clean copy?”

### L5 • Leaving a lesson

**Teacher, if new** “Take your time. The page will be here when you get back.” **Return after an interruption** “Shall we carry on with [concept]?” **Resume** shows the question, reference rows and saved draft. **Start again** restores the exercise, never the extraordinary scene. **Later** keeps the page. A learner who jumps into another town can open the required earlier practice at the bench. All existing specialist drills continue after these introductory exchanges with their own tables and feedback.
