/* Original MB-800 practice scenarios, organized by the Business Central topic that supports each answer. */
const ExamMB800 = (() => {
  const learn = 'https://learn.microsoft.com/en-us/dynamics365/business-central/';
  const questions = [];

  function topic(area, objective, article, choices, cases) {
    cases.forEach(([difficulty, answer, prompt, why, source], index) => {
      questions.push({
        id: '800-' + objective + '-' + (index + 1), exam: '800', area, objective, difficulty,
        prompt, choices: choices.slice(), correct: answer, why, source: learn + (source || article)
      });
    });
  }

  topic("setup", "company-template", "about-new-company",
    ["Evaluation with sample data","Advanced evaluation with complete sample data","Production with setup data only","Create a company with no data"], [
      ["easy",2,"A startup wants the supplied chart of accounts and payment methods, then will import its own customers. Which company template fits?","The production template includes initial configuration and leaves sample business records out."],
      ["medium",3,"A subsidiary has a mandated setup package covering even the chart of accounts. Which new-company option gives its consultant an empty starting point?","The no-data option leaves basic setup to the implementation team."],
      ["easy",0,"A trainer needs the ordinary demonstration company for an introductory class and specifically excludes advanced evaluation data. Which option fits?","The standard evaluation template supplies the basic example company."],
      ["medium",1,"A presales consultant needs the demonstration dataset covering advanced processes. Which option in Create New Company supplies it?","Advanced evaluation supplies the expanded demonstration setup and data."],
    ]);

  topic("setup", "configuration-tools", "admin-how-to-prepare-a-configuration-package",
    ["Configuration worksheet","Configuration package","Configuration template","Posted journal"], [
      ["easy",0,"A consultant wants to organize setup tables into areas and groups before choosing what to transport. What should she create?","The worksheet organizes implementation tables and can supply lines for a package."],
      ["easy",1,"An implementer must carry a chosen set of populated setup tables to a second company. What should she export?","A package carries setup data for reuse in another company."],
      ["medium",2,"Imported vendors have unique names and addresses but should all receive a common posting group. Which tool supplies field defaults during import?","A template supplies standard values when master records are created."],
      ["hard",3,"Master data has moved successfully. Which mechanism should create the opening vendor ledger entries for unpaid legacy invoices?","Posting journal lines creates ledger entries through the application. Configuration packages exclude posted-entry tables."],
    ]);

  topic("setup", "security-controls", "ui-define-granular-permissions",
    ["License entitlement","Permission set","Security filter","Profile"], [
      ["easy",1,"Which object groups permissions such as reading a table or executing a report so an administrator can assign them together?","A permission set bundles individual object permissions."],
      ["medium",2,"An employee may read customer records, but only those matching a specified field value. Which control restricts permitted rows?","A security filter adds record criteria to a table-data permission."],
      ["hard",0,"A user has been assigned SUPER but the right to use a feature is outside their purchased license. Which boundary still applies?","Effective access remains within the functionality granted by the license."],
      ["easy",3,"Which assignment gives a new buyer an appropriate Role Center and job-specific page layout?","A profile connects a role with its Role Center and page customizations.","admin-users-profiles-roles"],
    ]);

  topic("setup", "group-access", "ui-security-groups",
    ["Microsoft Entra security group","Business Central permission set","Effective Permissions","Company-specific permission assignment"], [
      ["easy",0,"For Business Central online, where should an administrator maintain membership in a reusable identity group shared across applications?","Membership of an online security group is managed in Microsoft Entra."],
      ["medium",1,"An existing security group is linked to Business Central. What should the administrator attach to grant its members the required application rights?","Permission sets define the rights inherited through the linked group."],
      ["hard",2,"A user inherits access from several groups. Which view helps an administrator inspect the resulting rights for that user?","Effective Permissions brings the contributing permissions together for inspection.","ui-define-granular-permissions"],
      ["medium",3,"A payroll group should receive its ledger privileges in just one company. What should the administrator configure when granting the permission set?","Scoping the assignment to a company limits where those rights apply.","ui-define-granular-permissions"],
    ]);

  topic("setup", "profiles", "admin-users-profiles-roles",
    ["Customize pages for the profile","Assign the profile to the user","Copy a profile","Clear a user’s personalization"], [
      ["medium",0,"Every employee assigned the dispatcher role needs the same rearranged Role Center. Where should an administrator make the shared layout change?","Profile-level customizations apply to the users of that profile."],
      ["easy",1,"A newly onboarded planner sees an unrelated Role Center. The correct planner profile already exists. What should the administrator do?","Assigning the existing profile gives the user its Role Center and role settings."],
      ["medium",2,"A team needs a second version of an existing role with a different shared layout. How can its administrator start from the existing configuration?","Copying the profile creates a separate starting point for the new role."],
      ["hard",3,"One user’s personal changes obscure a field visible to colleagues on the same customized profile. What can restore that user’s underlying layout?","Clearing their personalization removes the individual overlay on the profile layout."],
    ]);

  topic("setup", "change-log", "across-log-changes",
    ["Change Log Setup","Change Log Entries","Select individual fields for logging","Retention policy"], [
      ["easy",0,"Where should an administrator enable tracking of direct modifications to selected application tables?","Change Log Setup controls which tables and changes the application tracks."],
      ["easy",1,"An auditor needs the user, timestamp and recorded old and new values for a monitored field. Where should she look?","Change Log Entries contains recorded changes and their audit details."],
      ["medium",2,"A table has hundreds of frequently changed columns, but only edits to one field are under review. How should the administrator limit log volume?","Field-level selection restricts logging to the information the auditor needs."],
      ["medium",3,"The organization has an approved schedule for removing aged change-log records. Which mechanism can automate that schedule?","Retention policies define when eligible historical log records can be removed."],
    ]);

  topic("setup", "report-layout", "ui-manage-report-layouts",
    ["Word layout","Excel layout","Report dataset","Report layout selection"], [
      ["easy",0,"A document designer wants to arrange invoice fields using tables in a .docx file. Which report component should she create?","Word layouts use a Word document to arrange and format report fields."],
      ["easy",1,"Management wants a workbook presentation with worksheet formulas and PivotTables. Which layout type fits?","Excel layouts present report data using workbook features."],
      ["hard",2,"A required invoice reference is absent from the fields that any layout can bind. Which report component needs to supply the missing field?","A layout can display fields exposed by the underlying dataset."],
      ["medium",3,"Two usable branded layouts already exist for the same report. Which setting determines which layout normally runs?","A report can have several layouts with one selected for normal use."],
    ]);

  topic("setup", "queue-scheduling", "admin-job-queues-schedule-tasks",
    ["Job Queue Entry","Recurring Job settings","Earliest Start Date/Time","Job Queue Log Entries"], [
      ["easy",0,"A report must run in the background without an interactive user opening its request page each morning. What schedules the report?","A job queue entry schedules a report or codeunit for background execution."],
      ["medium",1,"An export must run every Monday and Wednesday. Which part of the job entry defines its repeating pattern?","Recurrence settings define which days and intervals repeat."],
      ["medium",2,"A one-time batch may run any time after the nightly import finishes at 02:00. Which field sets the earliest permitted execution time?","The earliest start marks the first eligible time for the scheduler to run the entry."],
      ["hard",3,"An unattended report failed overnight. Which history should support inspect for the job’s execution result and error?","The job queue log records the results of background executions."],
    ]);

  topic("setup", "number-series", "ui-create-number-series",
    ["Manual Nos.","Number series relationship","New number series line with a starting date","Ending No."], [
      ["easy",0,"New customers usually receive a generated identifier, but staff must occasionally enter a supplied customer number. Which option permits entry?","Manual Nos. permits users to enter an identifier on creation."],
      ["medium",1,"Two categories of items share one item-number setup field but use distinct sequences selected during entry. What connects the alternative series?","A relationship makes another series available for the same type of record."],
      ["hard",2,"Invoices should start a fresh numbering range next January while December postings keep using the existing range. How should the series be configured?","A dated series line selects the applicable range according to its starting date."],
      ["medium",3,"A branch has been allocated invoice numbers through INV2999. Which value prevents the range from continuing beyond that boundary?","The ending number defines the last available identifier in the range."],
    ]);

  topic("setup", "dimension-structures", "finance-dimensions",
    ["Dimension","Dimension value","Dimension set","Default dimension"], [
      ["easy",0,"In a reporting design, DEPARTMENT names the axis and SALES and SERVICE are members. What is DEPARTMENT?","A dimension names a classification used across transactions."],
      ["easy",1,"A controller adds NORTH as a selectable member of the REGION classification. What is NORTH?","A dimension value is a code within a particular dimension."],
      ["medium",2,"One posted entry carries both REGION=NORTH and DEPARTMENT=SERVICE. What represents the complete combination of values on that entry?","A dimension set stores a particular combination of dimension values."],
      ["medium",3,"Every order for a customer should initially carry the same market code from its customer card. What should be assigned to the customer?","Default dimensions supply values from master data on a transaction."],
    ]);

  topic("setup", "dimension-rules", "finance-dimensions",
    ["Code Mandatory","Same Code","No Code","Leave Value Posting blank"], [
      ["easy",0,"A travel account must carry a PROJECT value, but the value can vary by trip. Which default-dimension posting rule fits?","Code Mandatory requires a value and allows the user to choose which one."],
      ["medium",1,"A grant account must always post to the specific FUND code entered on its default-dimension record. Which rule enforces this?","Same Code enforces the assigned default value."],
      ["medium",2,"An account must never carry a salesperson dimension. Which value-posting rule should be selected for that dimension?","No Code disallows a dimension value on transactions for that account."],
      ["hard",3,"A consultant wants the suggested department to appear on purchase lines while allowing staff to replace it or remove it. Which Value Posting setting fits?","A blank posting rule supplies a default without imposing a value requirement."],
    ]);

  topic("setup", "dimension-conflicts", "finance-dimensions",
    ["Blocked dimension combination","Limited dimension combination","Default dimension priorities","Change Global Dimensions"], [
      ["easy",0,"Two reporting axes must never be used on the same entry, regardless of their individual values. Which setup enforces that rule?","Blocking the pair prevents the two dimensions from being used together."],
      ["medium",1,"Customers may use REGION and CHANNEL together except for NORTH with EXPORT. Which setup supports that exception?","A limited combination allows restrictions on individual pairs of values."],
      ["hard",2,"On a sales document, the customer and item propose different values for the same dimension. Which setup gives one default source precedence?","Default dimension priorities resolve competing master-data defaults by source."],
      ["hard",3,"A company has posted thousands of entries and must replace one of its two global dimensions. Which process updates the affected records?","Change Global Dimensions carries the global-dimension change through existing records."],
    ]);

  topic("setup", "approval-authority", "across-how-to-set-up-approval-users",
    ["Approver ID","Purchase Amount Approval Limit","Unlimited Sales Approval","Substitute"], [
      ["easy",0,"A buyer’s requests should go to a named manager. Which field on the buyer’s Approval User Setup line identifies that manager?","Approver ID names the user responsible for the requestor’s approvals."],
      ["medium",1,"A manager can sign off purchase requests up to 8,000 in local currency. Which field stores this ceiling?","The purchase approval amount limit is expressed in local currency."],
      ["medium",2,"A director may approve sales requests of any size but still has a separate purchase ceiling. What should be enabled?","Unlimited Sales Approval removes the sales ceiling independently of purchasing authority."],
      ["easy",3,"A manager needs an alternate person designated to receive delegated requests during an absence. Which setup field identifies the alternate?","The substitute identifies the person who can take delegated approval requests."],
    ]);

  topic("setup", "approval-sequence", "across-how-to-set-up-workflow-users",
    ["Either reviewer can complete the stage","Both reviewers must approve","The reviewer at sequence 1 acts first","Separate the requester from the approvers"], [
      ["medium",0,"A workflow group has only two approvers, both at sequence 1. Which outcome releases their group approval?","When every group member shares one sequence, one approval is sufficient."],
      ["hard",1,"One approver is at sequence 1 and two reviewers share the final sequence 2. After the first approval, what is required at sequence 2?","When a tied sequence is the last level after an earlier level, every approver at that final level must approve."],
      ["easy",2,"Three approvers have distinct sequence numbers 1, 2, and 3. Which reviewer receives the first approval step?","Distinct sequence numbers establish the order from lowest to highest."],
      ["hard",3,"A purchaser belongs to the same workflow group as an approver and can submit requests she is permitted to approve herself. Which redesign restores independent review?","Keeping the requester out of the approving group avoids automatic self-approval."],
    ]);

  topic("setup", "workflow-notify", "across-setting-up-workflow-notifications",
    ["Notification Schedule","Job queue for notifications","Notify-sender workflow response","Notification Email report layout"], [
      ["easy",0,"An approver wants routine workflow messages delivered on a weekly schedule. What should the administrator configure for this user?","The user’s notification schedule controls delivery timing."],
      ["hard",1,"Correct recipients and email addresses are in place, but all scheduled workflow notices have stopped. Which background mechanism should be checked?","Workflow notifications are dispatched through the job queue."],
      ["medium",2,"The initiator wants a message when a supervisor rejects a request. Which workflow change addresses that requirement?","A response that notifies the sender can run when the approval outcome is known."],
      ["medium",3,"All approval emails arrive, but the organization wants different wording and branding in the generated message. What should be customized?","The Notification Email report provides the format for workflow email messages."],
    ]);

  topic("setup", "workflow-basics", "across-workflow",
    ["Workflow event","Workflow condition","Workflow response","Workflow template"], [
      ["easy",0,"A workflow starts when a purchase document is sent for approval. What is the trigger called?","An event is the occurrence that starts or advances a workflow step."],
      ["medium",1,"Only requests for orders above a threshold should enter a workflow branch. What restricts the branch to qualifying records?","Conditions evaluate the record or event before a response runs."],
      ["medium",2,"When an order qualifies, a request must be created for an approver. Which part of a workflow performs that action?","A response specifies what the application does after an event qualifies."],
      ["easy",3,"A consultant wants a supplied starting point for a common purchase approval process. What should be used as the basis for the new workflow?","Templates supply predefined combinations of workflow events and responses."],
    ]);

  topic("setup", "copilot-settings", "enable-ai",
    ["Copilot & agent capabilities page","Allow data movement across geographies","Capability-specific user permissions","Deactivate the individual capability"], [
      ["easy",0,"An administrator needs an inventory of the AI capabilities available in this Business Central environment. Where should she start?","The capabilities page lists features and the controls available to administrators."],
      ["hard",1,"A supported capability is activated and user access is correct, but it requires processing in a different geography. Which environment control requires a governance decision?","Cross-geography data movement may need administrative approval before the feature is available."],
      ["medium",2,"An activated AI capability should be usable by a pilot group only. Which control distinguishes those users from the rest of the company?","Individual capabilities can use permissions to control which users can access them."],
      ["medium",3,"A company wants to stop use of one optional Copilot feature throughout its environment while keeping other capabilities available. What should the administrator do?","Administrators can deactivate a capability individually."],
    ]);

  topic("setup", "user-onboarding", "ui-how-users-permissions",
    ["Microsoft 365 admin center","User Card, Licenses FastTab","User Identifier Overview","On-premises user administration"], [
      ["easy",0,"A new employee has no tenant account and needs to sign in to Business Central online. Where can the administrator create the account and assign its license?","Online users originate in the Microsoft 365 tenant."],
      ["easy",1,"Support is looking at one Business Central user and wants to inspect the licenses recorded for that person. Where can it look?","The licenses section on the User Card shows the individual’s assigned licenses."],
      ["medium",2,"An auditor wants to sort several users in the Users list by their assigned licenses. Which action exposes that overview?","User Identifier Overview includes a User Licenses column."],
      ["medium",3,"A company maintains its own installation and needs to create users directly inside Business Central. Which deployment model supports this procedure?","On-premises installations support direct user management."],
    ]);

  topic("setup", "opening-entries", "ui-work-general-journals",
    ["Customer","Vendor","Bank Account","G/L Account"], [
      ["medium",0,"A cutover journal line represents an individually collectible invoice from the old system. Which Account Type creates the appropriate receivable ledger entry?","Posting against the customer creates an entry that later receipts can apply to."],
      ["medium",1,"A cutover accountant is entering an unpaid legacy invoice for a supplier. Which Account Type puts the bill in the subledger used for supplier payment application?","Vendor posting creates the supplier ledger entry used for payment application."],
      ["hard",2,"The opening balance for a checking account must appear in the bank account ledger as well as the general ledger. Which journal Account Type should represent the bank side?","Using Bank Account routes the posting through the bank subledger and its posting group."],
      ["easy",3,"A cutover accountant is entering accrued utilities with no subsidiary ledger or named counterparty. Which Account Type posts directly to the accrual account?","A G/L Account journal line addresses the ledger account directly."],
    ]);

  topic("setup", "series-application", "ui-create-number-series",
    ["Starting No.","Increment-by No.","Warning No.","Allow Gaps in Nos."], [
      ["easy",0,"The first identifier in a new equipment number range must be EQ1000. Which series-line field should contain it?","Starting No. defines where the range begins."],
      ["medium",1,"A master-data range should produce 1000, 1010, 1020 and so on. Which series-line setting determines the step of ten?","The increment specifies how far the next number advances."],
      ["medium",2,"An administrator wants a message as a finite range approaches exhaustion, before new numbers become unavailable. Which field sets the threshold?","Warning No. identifies the point at which a running-low warning appears."],
      ["hard",3,"An auditor has expressly permitted discontinuities for a high-volume, nonfinancial numbering sequence. Which option allows this behavior?","Allow Gaps in Nos. permits the series to use a numbering mechanism that can leave unused numbers."],
    ]);

  topic("setup", "audit-scope", "across-setup-auditing",
    ["G/L Account table","G/L Account Category table","Sensitive field monitoring","Page inspection"], [
      ["easy",0,"An auditor wants to record direct edits to the name or settings of individual chart-of-accounts records. Which table belongs in the change-log setup?","Individual general ledger accounts are stored in the G/L Account table."],
      ["medium",1,"Account codes remained unchanged but an auditor needs changes to the definitions of their financial statement categories. Which table should be tracked?","Category definitions are stored separately in G/L Account Category."],
      ["medium",2,"The compliance officer wants an email when someone changes a particular sensitive field. Which feature provides that alert?","Sensitive field monitoring can notify a recipient when a monitored value changes."],
      ["hard",3,"The audit team can see a setup field on a page but does not know which table to configure for tracking. Which tool helps identify the underlying table?","Page inspection reveals the source table used by the page."],
    ]);

  topic("setup", "dimension-shortcuts", "finance-dimensions",
    ["Global dimensions","Shortcut dimensions","Dimension value hierarchy","Dimension combinations"], [
      ["easy",0,"Management wants two particularly important dimensions directly available for filtering ledger entries throughout the application. What should it designate?","The two global dimensions have broad availability as ledger filters."],
      ["medium",1,"Data-entry clerks need direct line fields for additional dimensions beyond the two global ones. What should the consultant configure?","Shortcut dimensions expose frequently used dimensions on document and journal lines."],
      ["medium",2,"The controller wants departmental values grouped under begin-total and end-total headings for reporting. Which setup supports this structure?","Dimension value types and totaling organize values within one dimension."],
      ["hard",3,"A consultant is validating joint use of dimensions across sources on one document. Where are company-wide allowed or prohibited pairings controlled?","Dimension combinations define cross-dimension restrictions."],
    ]);

  topic("setup", "configuration-cutover", "admin-how-to-prepare-a-configuration-package",
    ["Import the related master records first","Post through a journal","Import directly into detailed ledger entries","Change the company display name"], [
      ["hard",0,"A legacy customer file references payment terms that do not yet exist in the target. With field validation enabled, what should the team do before importing those customers?","Reference data must exist when dependent fields are validated."],
      ["hard",1,"A package loaded item cards correctly, but none has an opening on-hand balance. How should the cutover team establish those balances?","A posted inventory journal creates the item ledger entries representing opening quantities."],
    ]);

  topic("trade", "item-definitions", "inventory-how-register-new-items",
    ["Inventory item","Service item type","Non-Inventory item type","Item template"], [
      ["easy",0,"A retailer stocks bolts and needs quantities and inventory value tracked as they move in and out. Which item type fits?","Inventory items support quantity and inventory-value tracking."],
      ["easy",1,"A shop sells installation hours as an item on invoices. The hours are units of labor with no stock to count. Which item type fits?","The Service item type represents work measured in units."],
      ["medium",2,"A business buys physical office supplies for internal consumption and deliberately excludes them from inventory tracking. Which item type fits?","Non-Inventory represents physical goods that do not require stock tracking."],
      ["medium",3,"A merchandiser needs the same posting groups and costing method applied when staff create many similar item cards. What should she prepare?","Item templates supply reusable default field values for new items."],
    ]);

  topic("trade", "catalog-classification", "inventory-how-work-item-attributes",
    ["Item attribute","Item category","Filter by Attributes","Attribute value translation"], [
      ["easy",0,"A catalog needs a searchable characteristic for fabric composition, with values such as linen and cotton. What should the consultant define?","An item attribute describes a characteristic and can have selectable values."],
      ["medium",1,"A whole product family should share attribute definitions so merchandisers need not add each one separately to every item. Where should attributes be assigned?","Items inherit attributes assigned to their item category."],
      ["medium",2,"A clerk knows the required width and finish but has no item number. Which Items action can narrow the catalog using those characteristics?","Filter by Attributes uses values such as width and finish to select matching items."],
      ["medium",3,"An item’s finish is correctly classified, but its attribute value should be readable in another language. What additional setup is appropriate?","Translations provide language-specific text for attributes and their values."],
    ]);

  topic("trade", "unit-conversion", "inventory-how-setup-units-of-measure",
    ["Base unit of measure","Purchase unit of measure","Sales unit of measure","Quantity rounding precision"], [
      ["easy",0,"A wholesaler buys cases and sells packs but counts individual bottles in inventory. Which unit should be BOTTLE on the item card?","Inventory quantities are expressed in the base unit."],
      ["medium",1,"A vendor quotes cartons of 24. After defining the carton conversion, which default avoids entering the carton unit on every purchase line?","The purchase unit is the normal unit for buying the item."],
      ["medium",2,"One item is stocked in meters and sold by a predefined reel. Which item default selects REEL on a new sales line?","The sales unit controls the normal unit used for sales."],
      ["hard",3,"Fractional alternate units convert into tiny residual base quantities due to rounding. Which item unit setting controls allowed quantity precision?","Quantity rounding precision helps ensure conversions round at the intended granularity."],
    ]);

  topic("trade", "cost-flow", "design-details-costing-methods",
    ["FIFO","Average","Specific","Standard"], [
      ["easy",0,"Which costing method normally assigns the cost of the oldest available inbound layer to a sale?","FIFO assumes the first inventory acquired is the first issued."],
      ["medium",1,"A tank holds inseparable batches of the same fluid at different purchase prices. Which method pools those costs for valuation?","Average costing allocates pooled cost to indistinguishable units."],
      ["medium",2,"A dealer wants each serial-numbered machine sold to carry the exact acquisition cost of that machine. Which method is designed for this?","Specific costing ties an identified unit to its own actual cost."],
      ["medium",3,"A factory uses a preset inventory cost and records differences between the preset amount and actual costs as variances. Which method fits?","Standard costing values inventory at the established standard and tracks variances."],
    ]);

  topic("trade", "stockkeeping-policy", "inventory-how-to-set-up-stockkeeping-units",
    ["A stockkeeping unit for the item and location","Create Stockkeeping Unit batch job","The matching stockkeeping unit card","Stockkeeping Unit Exists"], [
      ["easy",0,"One item must be replenished differently at the east and west depots. What record can hold the depot-specific settings?","A stockkeeping unit stores settings for an item at a location or for a variant."],
      ["medium",1,"Several item/location combinations need SKU records at deployment. Which tool can create the records together?","The batch job creates multiple SKU records without opening a card for each."],
      ["hard",2,"A matching SKU and its item card specify different replenishment settings. Which record has priority for that combination?","The SKU overrides the item-level setting for the applicable location or variant."],
      ["easy",3,"On an item card, which indicator tells a consultant that at least one SKU has already been created?","The Stockkeeping Unit Exists field is selected when the item has a SKU."],
    ]);

  topic("trade", "inventory-posting-records", "design-details-inventory-posting",
    ["Item ledger entry","Value entry","Item application entry","G/L entry"], [
      ["easy",0,"Which record carries the posted change in inventory quantity when a purchase receipt puts ten units into stock?","The item ledger records the quantity movement."],
      ["medium",1,"The quantity stayed at ten units while a later purchase invoice updated their actual cost. Which record type should an analyst inspect for cost amounts?","Value entries record the monetary effects associated with item ledger movements."],
      ["hard",2,"An analyst is tracing which inbound inventory supplied an outbound movement. Which record establishes the application between the item entries?","Item application entries link inbound and outbound inventory movements."],
      ["medium",3,"After inventory cost has been posted to the accounts, which record shows its debit or credit in the chart of accounts?","G/L entries record the accounting effect of inventory value."],
    ]);

  topic("trade", "sales-price-design", "sales-how-record-sales-price-discount-payment-agreements",
    ["Item unit price","Customer-specific sales price","Sales line discount","Invoice discount"], [
      ["easy",0,"All customers pay the same price for a new accessory and there are no special agreements. What is the simplest price to enter?","The basic unit price on the item supplies the ordinary sales price."],
      ["medium",1,"One customer has a negotiated fixed price per carton, independent of any percentage adjustment. Which setup should record the agreement?","A special sales price can restrict the unit price by customer, item and unit."],
      ["medium",2,"A retailer gets 8 percent off a particular item when it buys at least 50 on one line. Which discount setup fits?","A line discount can qualify on the item, customer and minimum line quantity."],
      ["hard",3,"A buyer earns a discount when the total of eligible amounts across different items reaches the agreed threshold. Which setup should be used?","An invoice discount evaluates the qualifying document total across lines."],
    ]);

  topic("trade", "purchase-price-design", "purchasing-how-record-purchase-price-discount-payment-agreements",
    ["Vendor purchase price","Purchase line discount","Vendor invoice discount","Validity dates on the price agreement"], [
      ["easy",0,"A supplier quotes a special direct unit cost for cartons of a particular item. Which setup can supply that cost on purchase lines?","A vendor purchase price records the negotiated cost for qualifying purchases."],
      ["medium",1,"A supplier offers a 5 percent allowance only on a certain item when purchased in bulk. Which setup represents that allowance?","Purchase line discounts apply a discount to qualifying vendor and item combinations."],
      ["medium",2,"A supplier allows 2 percent off a qualifying invoice total, irrespective of which eligible items reach the threshold. What should be configured?","Vendor invoice discounts use the total of eligible invoice lines."],
      ["hard",3,"A time-limited vendor price is incorrectly appearing on orders outside the promotion window. Which part of the agreement should the buyer inspect first?","Starting and ending dates limit when the special price qualifies."],
    ]);

  topic("trade", "receiving-calendar", "purchasing-date-calculation-for-purchases",
    ["March 5","March 8","March 10","March 12"], [
      ["medium",0,"Every day is a working day. A purchase line requests receipt on March 10 and the vendor lead time is five days. What order date is calculated?","Counting five days back from the requested receipt on March 10 gives March 5."],
      ["medium",1,"A purchase order is dated March 5 and has three days of vendor lead time. There is no requested date and every day is a working day. What is the planned receipt date?","Without a requested receipt date, planned receipt is order date plus vendor lead time."],
      ["hard",2,"A purchase is planned to arrive March 8. One day of inbound handling and one day of safety lead time apply. All days are working. When is stock expected to be available?","The two buffers add two days to planned receipt, placing expected availability on March 10."],
    ]);

  topic("trade", "carrier-setup", "sales-how-to-set-up-shipping-agents",
    ["Shipping agent","Shipping agent service","Shipping time on the service","Package tracking Internet address"], [
      ["easy",0,"A distributor wants a reusable code for each carrier it hires. What record should it create per carrier?","Shipping agents identify the carriers used for deliveries."],
      ["easy",1,"A single carrier offers both ground and overnight delivery. How should its separate service levels be represented?","Shipping agent services represent the options offered by a single carrier."],
      ["medium",2,"A carrier’s economy service takes four days in transit. Which setting on that service supports delivery-date calculation?","Service shipping time is used in order-promising and delivery calculations."],
      ["medium",3,"Users need a route from the posted shipment’s tracking details to the carrier’s tracking service. What address belongs on the shipping agent?","The carrier’s tracking Internet address supports looking up a package."],
    ]);

  topic("trade", "variant-choices", "inventory-item-variants",
    ["Variant code","Item card","Mandatory Variant if Exists","Availability by Variant"], [
      ["easy",0,"A shirt needs separate stock by size while retaining one item number. What identifies each size on document lines?","Variants distinguish stock within a single item."],
      ["medium",2,"An item has variants and staff sometimes omit the variant when posting. Which setup can require selection when variants exist?","The mandatory-variant setting prevents posting without a required variant code."],
      ["hard",3,"A seller sees enough units in total yet cannot promise ten in blue. Which availability breakdown should she inspect?","Availability by Variant separates supply for blue from stock of other variants."],
    ]);

  topic("trade", "warehouse-setup", "inventory-how-setup-locations",
    ["Location","Bin","In-transit location","Location card warehouse requirements"], [
      ["easy",0,"A business opens a second physical distribution center and needs a separate inventory balance there. Which master record should represent the site?","Locations separate inventory held at different sites."],
      ["easy",1,"One warehouse needs to distinguish rack A from rack B for storage within that site. What should identify each storage position?","Bins identify storage positions inside a location."],
      ["medium",2,"During transfers, goods can spend several days between two warehouses. What type of location can represent that intermediate stock?","An in-transit location holds stock between transfer shipment and receipt."],
      ["hard",3,"A site must require warehouse receipts before inbound orders are processed. Which setup determines this requirement for that site?","Warehouse settings on the Location Card determine the activities required at that location."],
    ]);

  topic("trade", "inventory-cost-example", "design-details-costing-methods",
    ["24","30","36","60"], [
      ["hard",0,"A FIFO item has six units received at 4 each, then six at 6. Six units are sold with automatic application in sequence. What inventory cost is issued?","FIFO uses the first six-unit layer, so the issue costs 6 × 4 = 24."],
      ["hard",1,"Six units at 4 and six at 6 are the only receipts in one average-cost period. Six units are then issued. With no other costs, what is the cost of the issue?","The twelve units cost 60 in total. Their average is 5, so six units cost 30."],
    ]);

  topic("finance", "posting-window", "finance-how-specify-posting-periods",
    ["General Ledger Setup","User Setup","Work date","Fixed posting boundaries"], [
      ["easy",0,"The controller wants a common date range in which staff may post in one company. Where should the default range be entered?","General Ledger Setup holds the company-wide allowed posting dates."],
      ["medium",1,"The controller must post a year-end adjustment in December while other users can post only in January. Where can the controller’s exception be granted?","User-specific posting dates can override the company’s general range."],
      ["hard",2,"The allowed posting period uses date formulas. A user changes My Settings and the calculated period moves. Which date drives the calculation?","The system evaluates dynamic posting-date formulas against the user’s work date."],
      ["hard",3,"Audit requires a cutoff that cannot shift when employees change their work dates. Which type of boundary should finance configure?","Explicit dates preserve an administrator-controlled cutoff."],
    ]);

  topic("finance", "fiscal-periods", "finance-accounting-periods-and-fiscal-years",
    ["Create Fiscal Year","New Fiscal Year","Date Locked","Close Year"], [
      ["easy",0,"Finance needs twelve monthly accounting periods starting July 1. Which action can generate the periods together?","Create Fiscal Year constructs a sequence using a start date, period count and period length."],
      ["medium",1,"When entering periods manually, which indicator designates the first period of a new fiscal year?","The New Fiscal Year field identifies the year boundary."],
      ["medium",2,"Which accounting-period flag prevents a user from changing its starting date?","Date Locked protects the structure of the period."],
      ["hard",3,"The period structure is final and finance wants the year marked closed before closing income statement accounts. Which action marks its periods closed?","Close Year marks the year’s periods closed. Posting access is governed by separate posting-date controls."],
    ]);

  topic("finance", "payment-timing", "finance-payment-terms",
    ["Document date","Posting date","Payment discount date","Due date"], [
      ["easy",0,"A sales invoice’s document date differs from its posting date. From which date are standard payment terms calculated?","Sales and purchase documents use the document date to calculate terms."],
      ["medium",2,"Which computed field states the last date on which an invoice can qualify for the agreed early-payment discount?","The payment discount date is the end of the early-payment window."],
      ["easy",3,"Which date on a vendor invoice identifies when the full amount is contractually payable?","The due date represents the maturity set by the payment terms."],
      ["medium",1,"The payment due date must stay based on June 5, but the expense belongs in the ledger on June 8. Which field should be June 8?","Posting date places the transaction in the ledger period independently of the document date.","finance-how-specify-posting-periods"],
    ]);

  topic("finance", "payment-term-examples", "finance-payment-terms",
    ["April 11","April 16","April 25","May 1"], [
      ["medium",0,"An invoice dated April 1 posts April 6. Its early-payment window is 10D. What is the last discount date?","Ten days after the April 1 document date is April 11."],
      ["hard",3,"An invoice dated April 1 posts April 6. Its due date calculation is 30D. What is the due date?","April has thirty days. Thirty days after April 1 is May 1."],
      ["medium",1,"A customer normally receives 30D terms. On a document dated April 6 the clerk selects 10D instead. When is that document due?","The document override applies, so adding ten days gives April 16."],
      ["medium",2,"A vendor invoice is dated April 10 with 15D terms. The invoice arrives on April 16. Which due date should the clerk expect?","Terms run from the document date, giving April 25."],
    ]);

  topic("finance", "deferral-setup", "finance-how-defer-revenue-expenses",
    ["Deferral template","Deferral account","Default Deferral Template on the item","Deferral schedule on the document line"], [
      ["easy",0,"A standard pattern should spread annual service revenue across twelve periods. What reusable setup defines the pattern?","A deferral template defines how the deferred amount is distributed."],
      ["medium",1,"Where should the balance awaiting future revenue recognition be carried before recognition?","The template’s deferral account is a balance sheet account holding the deferred amount."],
      ["medium",2,"Every sale of one subscription should propose the same deferral code automatically. Where should it be assigned for that product?","The item’s default deferral template supplies the code on the document line."],
      ["hard",3,"One contract has an unusual first recognition date while later contracts should continue using the normal template. What should be adjusted before posting?","The schedule on the individual line can be reviewed and changed for that transaction."],
    ]);

  topic("finance", "deferral-method", "finance-how-defer-revenue-expenses",
    ["Equal per Period","Days per Period","User-Defined","Deferral %"], [
      ["easy",0,"The same fraction of a deferred fee should be recognized each accounting period, even if the periods have different numbers of days. Which calculation method fits?","Equal per Period divides the deferred amount evenly across periods."],
      ["medium",1,"Revenue recognition must reflect the actual count of days in each covered period. Which calculation method fits?","Days per Period distributes the deferral according to day counts."],
      ["medium",2,"A contract’s recognition follows separately negotiated milestones with manually specified amounts. Which calculation method fits?","User-Defined lets the accountant enter the schedule amounts."],
      ["hard",3,"Only 70 percent of a line should be deferred and the rest recognized immediately. Which template field controls the eligible portion?","Deferral % controls how much of the line amount is distributed across the schedule."],
    ]);

  topic("finance", "currency-accounts", "finance-set-up-currencies",
    ["Realized Gains Account","Realized Losses Account","Unrealized Gains Account","Unrealized Losses Account"], [
      ["medium",0,"A foreign receivable settles for more local currency than its original carrying amount. With no previous adjustment, which currency setup account receives the difference?","Collection completes the transaction and the higher local receipt produces a realized gain."],
      ["medium",1,"Paying a foreign vendor now takes more local currency than was recorded for the invoice. With no prior adjustment, where does the unfavorable difference post?","Settlement produces a realized loss when the liability costs more to discharge."],
      ["hard",2,"An unpaid receivable is worth more in local currency at month-end than at initial posting. Which account records the favorable remeasurement before settlement?","An open receivable’s increase in local value produces an unrealized gain."],
      ["hard",3,"An open foreign payable is worth more in local currency at month-end. Where does its unfavorable adjustment go while it remains unpaid?","Remeasuring the open liability produces an unrealized loss."],
    ]);

  topic("finance", "payment-method-defaults", "finance-payment-methods",
    ["Customer Payment Method Code","Vendor Payment Method Code","Payment Method Code on the purchase document","Payment Terms Code"], [
      ["easy",0,"All new invoices for one customer should suggest bank transfer as the collection method. Where should this default be saved?","The customer card supplies the default method on new sales documents."],
      ["easy",1,"A supplier always receives checks and new purchase documents should propose that method. Which card setting supplies it?","The vendor’s Payment Method Code supplies its purchasing default."],
      ["medium",2,"One bill will be paid in cash, although the vendor normally receives a check. What should the buyer change for that bill alone?","Overriding the document’s method leaves the vendor’s normal preference intact."],
      ["medium",3,"A consultant set up a payment method for checks but also needs the rule that determines when invoices are due. Which code represents that rule?","Payment terms define maturity and discount calculations."],
    ]);

  topic("finance", "gl-account-types", "finance-chart-of-accounts",
    ["Posting","Heading","Total","End-Total"], [
      ["easy",0,"A new utilities expense account will receive debits from purchase invoices. What G/L account type is appropriate?","Only posting accounts receive transactions."],
      ["easy",1,"Finance wants a descriptive section label in its chart with no postings or calculated amount. Which type should it use?","Heading provides a descriptive line."],
      ["medium",2,"A standalone chart line must total a specified set of nonadjacent accounts using a totaling expression. Which type fits?","Total supports an explicit totaling expression."],
      ["hard",3,"Several accounts are bracketed by Begin-Total, followed by one line that closes the section and displays the group balance. Which type finishes the section?","End-Total closes a Begin-Total grouping."],
    ]);

  topic("finance", "account-categories", "finance-chart-of-accounts",
    ["Assets","Liabilities","Equity","Expense"], [
      ["easy",0,"Which category should hold prepaid insurance for service that will be received next fiscal year?","Unused prepaid insurance is a resource held for future benefit."],
      ["medium",1,"A customer paid an advance for services that are still owed. Which category should contain the corresponding obligation?","An unearned advance represents a liability until service is delivered."],
      ["medium",2,"An owner’s permanent capital contribution must be classified separately from sales and loans. Which category fits?","Owner contributions increase equity."],
    ]);

  topic("finance", "report-design", "bi-how-work-account-schedule",
    ["Row definition","Column definition","G/L budget","Dimension filter"], [
      ["medium",0,"A financial statement should list sales, returns and a calculated net revenue subtotal as separate lines. Which definition organizes those lines?","The row definition determines the statement’s line structure and formulas.","bi-how-work-account-schedule"],
      ["medium",1,"Management wants actuals, budget and variance shown side by side for the same rows. Which definition organizes those comparisons?","Column definitions determine the measures or periods presented side by side."],
      ["easy",2,"The financial report already shows actual results. What data must exist before it can meaningfully compare them against planned G/L amounts?","Budget comparisons require a populated G/L budget."],
      ["hard",3,"Two department heads use the same report layout but each must examine entries coded to their own department. Which report restriction provides the split?","A department dimension filter limits figures to the selected dimension value."],
    ]);

  topic("finance", "general-posting-matrix", "finance-posting-groups",
    ["General Business Posting Group","General Product Posting Group","General Posting Setup","Customer Posting Group"], [
      ["easy",0,"A controller separates sales to domestic and export customers using the who-we-trade-with side of posting setup. Which field supplies that side?","The general business group classifies the customer or vendor."],
      ["easy",1,"Hardware and services should map differently on the what-was-sold side of general posting. Which group distinguishes them?","The general product group classifies the item or resource."],
      ["hard",2,"An export customer and a hardware item both have valid group codes, but their combination has no sales account. Where must the account mapping be added?","General Posting Setup maps each business/product pair to the relevant accounts."],
      ["medium",3,"The sales revenue account is correct but the invoice debits the wrong trade receivables control account. Which group should be reviewed first?","The customer posting group controls the receivables account."],
    ]);

  topic("finance", "subledger-groups", "finance-posting-groups",
    ["Vendor Posting Group","Bank Account Posting Group","FA Posting Group","Inventory Posting Group"], [
      ["easy",0,"A supplier’s purchase invoice must credit a particular accounts payable control account. Which group supplies that account?","Vendor posting groups map the payable side of supplier postings."],
      ["medium",1,"Two checking accounts should update different G/L accounts. What group on the bank account cards determines their mapping?","Bank account posting groups connect bank ledger transactions to G/L accounts."],
      ["medium",2,"Equipment and vehicles need different depreciation expense and accumulated depreciation accounts. Which group defines these fixed-asset accounts?","FA posting groups define accounts for each kind of asset posting."],
      ["medium",3,"The controller wants different inventory valuation accounts for finished goods and raw materials held at the same location. Which item group distinguishes them?","The inventory posting group differentiates item classes within inventory posting setup."],
    ]);

  topic("finance", "allocation-methods", "finance-allocate-revenue-costs",
    ["Fixed allocation","Variable allocation","Statistical account","Test Allocation"], [
      ["easy",0,"The lease always splits 60 percent to distribution and 40 percent to retail. Which allocation type stores this stable split?","Fixed allocations preserve the shares defined by finance."],
      ["medium",1,"Cleaning cost must be split according to occupied floor area, which changes monthly. Which allocation type should derive the split?","Variable allocations calculate shares using data for the selected period."],
      ["medium",2,"An allocation must use headcount rather than monetary balances as its breakdown basis. Which account type can store that measure?","Statistical accounts record nonfinancial measures such as headcount."],
      ["hard",3,"A new allocation definition is complete. Finance wants to try several amounts before using it on a journal. Which action previews the distribution on the setup page?","Test Allocation calculates trial distributions for an entered amount."],
    ]);

  topic("finance", "allocation-examples", "finance-allocate-revenue-costs",
    ["240","360","600","840"], [
      ["medium",1,"A fixed allocation assigns 30 percent of a 1,200 charge to administration. What amount goes to that department?","1,200 multiplied by 30 percent is 360."],
      ["hard",0,"A variable allocation splits 1,200 by headcount. Repairs has 6 people and assembly has 24. What share goes to repairs?","Repairs accounts for 6 of 30 heads, so its share is 1,200 × 6/30 = 240."],
      ["medium",3,"A fixed allocation has shares of 7 and 3. Of a 1,200 expense, how much goes to the destination with seven shares?","Seven of ten shares receives 70 percent, or 840."],
      ["hard",2,"A variable allocation uses a current-period driver. The two destinations both have 8 units this period, versus 2 and 14 last period. What part of 1,200 goes to the first destination?","The current-period data divides the amount equally. Half of 1,200 is 600."],
    ]);

  topic("finance", "alternative-posting", "finance-posting-groups",
    ["Allow Multiple Posting Groups in sales setup","Alternative Groups on the posting group","Allow Multiple Posting Groups on the customer","Application transfers between control accounts"], [
      ["easy",0,"A company is starting to allow alternative customer posting groups on sales documents. Which company-level switch enables the feature?","Sales & Receivables Setup enables multiple posting groups for customers."],
      ["medium",1,"The controller allows one substitute receivables group for domestic customers but excludes all other groups. Where should she define that relationship?","Alternative Groups defines the permitted substitutes for a posting group."],
      ["hard",2,"Sales setup permits alternatives and the domestic group has substitutes. One customer still cannot use them. Which customer-specific setting should be checked?","The customer card must also allow multiple posting groups."],
      ["hard",3,"A posted invoice and its fully applied payment used different allowed receivables control accounts. How does the application balance those G/L accounts?","Business Central transfers the applied amount between the control accounts when entries with different posting groups are applied."],
    ]);

  topic("finance", "bank-configuration", "bank-how-setup-bank-accounts",
    ["Blank currency code","A specific foreign currency code","Use as Default for Currency","A bank account posting group"], [
      ["easy",0,"The company’s main checking account is in its local currency. Which Currency Code should the consultant normally select?","A blank currency code represents the company’s local currency."],
      ["medium",1,"A second bank account should accept payments and checks only in EUR, the company’s foreign currency. What should be assigned on its card?","Specifying EUR limits bank transactions and checks to the account currency."],
      ["medium",2,"All new sales documents in EUR should normally show one designated company bank account. What should be enabled on that account?","Use as Default for Currency supplies the account for documents using its currency."],
      ["hard",3,"A new bank account needs to create corresponding entries in the intended G/L control account whenever it is used in a journal. What provides that connection?","The bank account posting group maps the bank ledger to the corresponding G/L account."],
    ]);

  topic("finance", "supplier-bank-setup", "purchasing-how-set-up-vendors-bank-accounts",
    ["Vendor Bank Account Card","Preferred Bank Account Code","Sensitive field monitoring","Vendor Bank Account Approval Workflow"], [
      ["easy",0,"Where should a buyer register a supplier’s IBAN and SWIFT details for payment exports?","Vendor bank account records hold the supplier’s payment details."],
      ["medium",1,"A vendor accepts transfers into two accounts but one should normally populate payment journal lines. Which field selects it?","The preferred bank account identifies the default beneficiary account."],
      ["hard",2,"Treasury wants an alert whenever a supplier’s existing bank account number is changed. What should it configure?","Field monitoring can notify the designated recipient when sensitive values change."],
      ["medium",3,"Before a newly added beneficiary account is accepted, treasury requires review by a second person. Which supplied workflow is designed for this?","The vendor bank account approval workflow routes new vendor banking records for review."],
    ]);

  topic("finance", "journal-structure", "ui-work-general-journals",
    ["Journal template","Journal batch","Balancing account","Document number series"], [
      ["easy",0,"Finance wants to define an entire type of journal with common layout and source settings. What should it configure?","A journal template groups shared settings for a type of journal."],
      ["medium",1,"Two accountants use the same general journal type and require separate sets of unposted lines. What should each use?","Batches separate working lines within the same template."],
      ["medium",2,"Most lines in a batch should automatically propose the same offsetting bank account. Which default should be set on the batch?","The batch balancing account supplies the offset on journal lines."],
      ["hard",3,"A batch must assign traceable sequential document identifiers to journal transactions. Which batch setting should finance review?","The configured number series supplies document numbers for the batch."],
    ]);

  topic("finance", "recurring-setup", "ui-work-general-journals",
    ["Fixed","Variable","Balance","Reversing Fixed"], [
      ["easy",0,"A recurring monthly subscription expense uses the same amount each time and should stay posted. Which recurring method retains the amount?","Fixed carries the journal amount forward for the next posting."],
      ["medium",1,"A recurring electricity expense has a new amount each month. Which method retains the line but clears its amount for fresh input?","Variable resets the amount after posting."],
      ["hard",2,"A clearing account’s entire current balance must be distributed at each month-end. Which recurring method uses the account balance as its starting amount?","Balance allocates the balance of the account on the line."],
      ["hard",3,"A recurring month-end accrual always uses the same amount, and its posting must reverse the following day using the default reversal interval. Which method fits?","Reversing Fixed retains the amount and generates a reversing entry."],
    ]);

  topic("finance", "vendor-record", "purchasing-how-register-new-vendors",
    ["Vendor template","Remit-to address","Vendor card","Apply Template"], [
      ["easy",0,"A new supplier class shares payment terms and posting defaults. Which reusable record should initialize new vendor cards?","A vendor template supplies predefined field values to new suppliers."],
      ["medium",1,"A supplier ships from a branch but wants mailed checks sent to its headquarters. Which vendor record stores the distinct payment mailing destination?","A remit-to address identifies where a vendor wants payments sent."],
      ["easy",2,"Which master record represents the supplier named on a purchase invoice and holds its normal purchase and payment terms?","The vendor card stores the supplier identity and purchasing defaults."],
      ["medium",3,"An administrator has already defined the right vendor template and wants to use it on selected existing vendors. Which action is intended for that task?","Apply Template applies a saved template to the selected vendor records."],
    ]);

  topic("finance", "vendor-application-records", "payables-how-apply-purchase-transactions-manually",
    ["Vendor ledger entry","Detailed vendor ledger entry","Amount to Apply","Applies-to ID"], [
      ["easy",0,"In the vendor subledger, what record represents the posted supplier invoice as a whole?","A vendor ledger entry represents the invoice or other posted transaction for the vendor."],
      ["hard",1,"Which record type preserves the application activity that changes the remaining balance of a vendor invoice?","Detailed vendor ledger entries record application movements against vendor ledger entries.","application/base-application/table/microsoft.purchases.payables.detailed-vendor-ledg.-entry"],
      ["medium",2,"A vendor payment will settle only part of a selected invoice. Which field in Apply Vendor Entries controls the portion of that invoice to settle?","Amount to Apply sets the amount included in the application."],
      ["medium",3,"A payment must be assigned to several selected vendor ledger entries at once. Which identifier marks the group of entries for application?","Setting the applies-to ID identifies the entries to apply together."],
    ]);

  topic("finance", "payment-proposals", "payables-how-suggest-vendor-payments",
    ["Last Payment Date","Find Payment Discounts","Available Amount (LCY)","Summarize per Vendor"], [
      ["medium",0,"Finance wants the payment suggestion batch to include invoices due through a particular cutoff. Which option sets the cutoff?","The last payment date controls which due dates the suggestion considers."],
      ["medium",1,"Treasury wants the proposal to consider paying certain invoices early to earn their prompt-payment discounts. Which option enables this selection?","Find Payment Discounts includes entries eligible for favorable early payment."],
      ["hard",2,"Treasury has a limited funding pool and wants the suggestion to consider only that available local-currency amount. Which field represents the pool?","Available Amount limits the funds considered by the payment suggestion."],
      ["medium",3,"A bank run should use one proposed payment per vendor rather than one journal line per invoice when eligible for summarization. Which option fits?","Summarize per Vendor combines eligible entries into vendor-level payment lines."],
    ]);

  topic("finance", "customer-record", "sales-how-register-new-customers",
    ["Use the sole customer template","Choose from the available customer templates","Save as Template","Create a customer from the contact"], [
      ["medium",2,"A completed customer card contains reusable settings for a new distributor class. Which action can capture them for future master records?","Saving the card as a template preserves the reusable configuration."],
      ["hard",3,"A prospect already exists as a contact and now requires a receivables account. Which action can reuse its existing identity details?","Business Central can create a customer from a contact when the relationship changes."],
    ]);

  topic("finance", "customer-application-records", "receivables-how-apply-sales-transactions-manually",
    ["Customer ledger entry","Detailed customer ledger entry","Remaining Amount","Applies-to Doc. No."], [
      ["easy",0,"Which customer-side record represents the invoice created by posting a sale on account?","A customer ledger entry records the customer transaction."],
      ["hard",1,"A customer invoice has several applications and a payment discount. Which record type explains the movements behind its changing balance?","Detailed customer ledger entries record applications, discounts and other adjustments to the customer entry.","application/base-application/table/microsoft.sales.receivables.detailed-cust.-ledg.-entry"],
      ["medium",2,"A collector must identify the amount still unpaid on an invoice after several receipts. Which field reflects the unsettled portion?","Remaining Amount incorporates the applications to the invoice."],
      ["medium",3,"A clerk is entering a receipt for one specific invoice directly on a cash receipt journal line. Which field can identify the invoice to settle?","Applies-to Doc. No. links the journal payment to a particular open document."],
    ]);

  topic("finance", "payment-registration-setup", "receivables-how-reconcile-customer-payments-list-unpaid-sales-documents",
    ["Payment Registration Setup","Register Customer Payments","Post as Lump Payment","Payment Reconciliation Journal"], [
      ["easy",0,"A clerk wants payment registration to default to the company checking account each time. Where should the balancing account be set?","Payment Registration Setup holds the default balancing account for registration."],
      ["easy",1,"Which page allows a clerk to mark listed unpaid customer documents as paid and post corresponding receipts?","Register Customer Payments presents documents available for manual payment registration."],
      ["hard",2,"One customer makes a single transfer covering three invoices on the same date. Which registration action can create a single receipt for all three?","Lump payment groups selected payments for the same customer and payment date."],
      ["medium",3,"A bank file should drive automatic payment matching for both customers and vendors. Which journal is intended for that workflow?","The payment reconciliation journal supports importing bank data and applying payments automatically."],
    ]);

  topic("finance", "fa-classification", "fa-how-setup-general",
    ["FA class","FA subclass","FA location","Fixed Assets Setup"], [
      ["easy",0,"An organization needs broad groups such as EQUIPMENT and BUILDINGS for asset reporting. Which classification level should it set up?","FA classes define the broad asset hierarchy."],
      ["medium",1,"Within EQUIPMENT the accountant wants separate groups for presses and lathes. What should she define below the class?","Subclasses provide the finer classification within an FA class."],
      ["medium",2,"The engineer needs an asset’s physical site recorded independently of its classification or posting accounts. Which code should be maintained?","FA location identifies where the asset is located."],
      ["easy",3,"Where does finance configure company-wide fixed asset behavior and the number series used for assets?","Fixed Assets Setup holds general settings for the asset system."],
    ]);

  topic("finance", "fa-books", "fa-how-setup-depreciation",
    ["Assign multiple depreciation books","Enable G/L integration for the posting type","Fixed Asset Journal","Use Rounding in Periodic Depr."], [
      ["medium",0,"One vehicle depreciates over three years for tax and five years for financial reporting. How should these parallel requirements be modeled?","Separate books on the same asset carry distinct depreciation terms."],
      ["hard",1,"Asset depreciation in a particular book must update G/L accounts. Which setting connects that posting activity to the G/L?","Integration is selected by activity on the depreciation book."],
      ["medium",2,"The accountant needs a journal for an internal book whose depreciation posting has no G/L integration. Which journal fits?","The Fixed Asset Journal supports asset entries for posting types without G/L integration."],
      ["hard",3,"A depreciation book should calculate periodic depreciation in whole numbers by policy. Which option controls this?","The rounding option rounds calculated periodic depreciation to whole numbers."],
    ]);

  topic("finance", "fa-depreciation-method", "fa-depreciation-methods",
    ["Straight-Line","Declining-Balance 1","Manual","User-defined depreciation table"], [
      ["easy",0,"A machine should lose an equal amount of depreciable value each full year throughout its useful life. Which depreciation method fits?","Straight-line spreads depreciable value at a uniform rate."],
      ["medium",1,"An asset should take a constant percentage of its declining book value under the DB1 method. Which option should be selected?","Declining-Balance 1 applies a declining-balance percentage rather than an equal annual amount."],
      ["medium",2,"Finance will enter depreciation amounts individually without having Business Central calculate them. Which method should be selected?","Manual depreciation leaves the amount to the accountant."],
      ["hard",3,"A specialist supplies varying periodic percentages that do not follow the standard straight-line or declining-balance methods. Which setup can model the pattern?","A user-defined depreciation table stores custom depreciation percentages."],
    ]);

  topic("finance", "fa-record-model", "fa-how-acquire",
    ["Main asset with components","Depreciation book assignment","Copy Fixed Asset","Assisted Fixed Asset Acquisition"], [
      ["medium",0,"A packaging line consists of several separately tracked machines. What asset relationship lets finance view the whole line and its components?","A main asset can group individual asset cards as components."],
      ["easy",1,"A new asset card exists but cannot yet be acquired. What assignment defines its depreciation treatment before acquisition?","An asset needs an assigned depreciation book before acquisition."],
      ["medium",2,"The accountant wants to create similar asset records based on an existing machine. Which action supplies a starting point from its existing card?","Copy Fixed Asset reuses an asset’s setup for new records."],
      ["hard",3,"An asset and its book are set up. Which guided process can create and post the acquisition journal lines?","Assisted Fixed Asset Acquisition builds and posts the required acquisition entries."],
    ]);

  topic("finance", "fa-numeric", "fa-depreciation-methods",
    ["1,200","2,400","3,000","9,600"], [
      ["medium",1,"An asset costs 12,000, has zero salvage value and a five-year straight-line life. With five equal full years, what is one year’s depreciation?","The depreciable basis of 12,000 divided over five years gives 2,400."],
      ["hard",0,"A new asset costs 12,000 and has estimated salvage of 2,400. Over eight equal full years, what annual straight-line amount follows?","The depreciable basis is 9,600. Dividing by eight gives 1,200."],
      ["medium",3,"A 12,000 asset with no salvage has incurred one full year of 2,400 depreciation. There are no other entries. What is its remaining book value?","Book value equals acquisition cost less accumulated depreciation, or 9,600."],
      ["hard",2,"A straight-line book is configured for a fixed yearly amount of 6,000 and a 360-day depreciation year. What charge corresponds to 180 depreciation days?","The fixed annual amount is prorated by 180/360, yielding 3,000."],
    ]);

  topic("finance", "inventory-accounts", "finance-posting-groups",
    ["Inventory Posting Setup","VAT Posting Setup","General Posting Setup","Blocked on the general posting setup line"], [
      ["easy",0,"Which setup maps a location and inventory posting group combination to its inventory asset account?","Inventory Posting Setup supplies the balance sheet inventory account for this combination."],
      ["medium",1,"A transaction has the correct revenue account but an incorrect VAT rate for its business and product VAT groups. Which matrix needs review?","VAT Posting Setup combines the two VAT groups and determines rates and accounts."],
      ["hard",2,"An item sale posts inventory to the correct warehouse asset account but posts cost of goods sold to the wrong expense account. Which mapping determines the expense account?","The general business and product group combination determines the cost of goods sold account."],
      ["medium",3,"A historic general posting combination must be retained for audit but should never be used on new postings. Which control should finance use?","Blocking the setup line prevents future use while preserving its history."],
    ]);

  topic("finance", "setup-requirements", "purchasing-how-record-purchases",
    ["Ext. Doc. No. Mandatory in Purchases & Payables Setup","Vendor Posting Group on the vendor card","Purchase Order Nos. in purchasing setup","Payment Terms Code on the invoice"], [
      ["medium",0,"All purchase invoices must include the supplier’s external invoice reference before posting. Which purchasing setup enforces this?","The external-document-number requirement validates the vendor’s document number when posting."],
      ["hard",3,"One purchase invoice must use a special due-date agreement while future invoices keep the vendor default. Which field on this document should finance change?","Document-specific payment terms recalculate this invoice’s maturity without changing the supplier default.","finance-payment-terms"],
    ]);

  topic("operations", "filter-expressions", "ui-enter-criteria-filters",
    ["1000..1999","<>1000",">=1000","..1000"], [
      ["easy",0,"A numeric field should show values from 1000 through 1999 inclusive. Which filter fits?","Two dots between bounds describe an inclusive range."],
      ["medium",1,"A numeric list should include every value except exactly 1000. Which filter expresses that exclusion?","The unequal operator excludes only its operand."],
      ["medium",2,"A numeric balance filter must include 1000 and all larger values with no upper bound. Which expression fits?","Greater than or equal includes the threshold and every larger number."],
      ["medium",3,"A numeric field must include values up to and including 1000 with no lower bound. Which expression fits?","An open lower range ending in 1000 includes the boundary and all smaller values."],
    ]);

  topic("operations", "page-tools", "across-inspect-page",
    ["Page inspection","Personalize","Customize pages for a profile","Save a filtered view"], [
      ["medium",0,"Support needs the underlying table ID and technical field names for the current customer page. Which tool reveals the source metadata?","Page inspection exposes the page and its underlying data structure."],
      ["easy",1,"One employee wants the due-date column nearer the left edge of her own list. What should she use?","Personalization changes that user’s page layout.","ui-personalization-user"],
      ["medium",2,"An administrator wants the same Role Center changes for all staff assigned a shared role. Which tool operates at the role level?","Profile customization supplies layout choices to users of that profile.","admin-users-profiles-roles"],
      ["hard",3,"A user repeatedly needs the same filtered purchase orders but wants to preserve the ordinary unfiltered list too. What should she do?","Saving a filtered view lets the user return to that selection without replacing other views.","ui-views"],
    ]);

  topic("operations", "analysis-mode", "analysis-mode",
    ["Group rows","Pivot mode","Analysis tab","Aggregation"], [
      ["easy",0,"An analyst wants each customer’s entries collected into one collapsible section within an analysis. Which operation organizes the rows?","Grouping gathers rows with matching values under a common heading."],
      ["medium",1,"The same list should show departments down the side and monthly totals across the top. Which analysis mode supports the cross-tab view?","Pivot mode turns distinct values into columns for a cross-tabulation."],
      ["medium",2,"A controller wants to keep a customer-focused analysis and a date-focused analysis of the same page. What can preserve each configuration?","Separate analysis tabs retain different views of the same data."],
      ["hard",3,"An analysis currently counts amount records. Finance needs the sum of their amounts for each group. What should the analyst change?","The aggregation determines whether a numeric field is counted, summed or otherwise summarized."],
    ]);

  topic("operations", "excel-workflow", "across-work-with-excel",
    ["Open in Excel","Edit in Excel","Publish in the Excel add-in","Refresh in the Excel add-in"], [
      ["easy",0,"An accountant needs a spreadsheet snapshot of a list for offline analysis with no publishing workflow. Which export action fits?","Open in Excel creates a workbook for viewing and analysis."],
      ["easy",1,"A clerk must update supported customer fields from a workbook and save them back to Business Central. Which action starts the connected editing workflow?","Edit in Excel creates a workbook connected through the Business Central add-in."],
      ["medium",2,"The user changed customer records in a connected workbook and saved the workbook file. What action writes those edits back to Business Central?","Publish sends changes through the add-in to Business Central."],
      ["hard",3,"The connected workbook has no pending changes and should show the latest records posted by colleagues. Which add-in command reloads current data?","Refresh retrieves the latest Business Central data into the workbook."],
    ]);

  topic("operations", "purchase-quote", "purchasing-how-request-quotes",
    ["Purchase quote","Make Order","Purchase order","Quote No. on the resulting order"], [
      ["easy",0,"A buyer is asking a supplier for price and delivery terms and has not yet committed to buy. Which document is appropriate?","A purchase quote records a proposed purchase before an order is placed."],
      ["medium",1,"The vendor accepted the quoted terms. Which standard quote action carries those details forward into the purchasing commitment?","Make Order converts the purchase quote to a purchase order."],
      ["medium",2,"After conversion, the warehouse needs the document on which to record subsequent partial receipts. Which document should it open?","The resulting purchase order handles receiving and subsequent invoicing."],
      ["medium",3,"A buyer has converted a purchase quote to an order and needs to identify the original internal offer. Which field on the order preserves that reference?","The Quote No. field on the new order records the source quote number."],
    ]);

  topic("operations", "purchase-order-post", "purchasing-how-record-purchases",
    ["Receive","Invoice","Receive and Invoice","Qty. to Receive"], [
      ["easy",0,"Goods arrived against a purchase order this morning, but the bill is still outstanding. Which posting option records only the physical arrival?","Receive posts receipt quantities while leaving them available for later invoicing."],
      ["medium",1,"All goods on an order have already been posted as received. The vendor bill now arrives for the received units. Which posting option completes billing without another receipt?","Invoice bills quantities already received."],
      ["medium",2,"All ordered units and the verified vendor bill arrive together. Which order posting option performs both steps?","Receive and Invoice posts the physical receipt and the payable together."],
      ["hard",3,"Only 18 of 30 units have arrived. Which line field should the buyer set to 18 before posting the receipt while keeping the order for 30?","Qty. to Receive limits this posting and preserves the balance on the order."],
    ]);

  topic("operations", "excess-receipt", "purchasing-how-record-purchases",
    ["Over-Receipt Tolerance %","Approval Required on the over-receipt code","Over-Receipt Quantity","Resolve the excess with the vendor"], [
      ["medium",0,"A supplier agreement permits deliveries up to 5 percent above the order. Which field sets the permissible percentage?","The over-receipt code’s tolerance defines the allowed excess relative to the order."],
      ["medium",1,"Excess stock within tolerance still requires a supervisor’s approval. Which option should accompany the over-receipt approval workflow?","Approval Required on the code flags over-receipts that need approval."],
      ["easy",2,"An order calls for 100 units and 103 arrive. Which field represents only the three extra units?","Over-Receipt Quantity is the amount over the ordered quantity."],
      ["hard",3,"The warehouse accepts an allowed over-receipt, but the supplier’s invoice covers only the original quantity. What should purchasing do about the financial difference?","Business Central does not settle excess-quantity billing automatically. The buyer must agree the appropriate invoice or other handling with the supplier."],
    ]);

  topic("operations", "undo-posting", "finance-how-reverse-journal-posting",
    ["Undo Receipt","Undo Shipment","Reverse Transaction","Post a corrective credit memo"], [
      ["medium",0,"A simple-location purchase receipt mistakenly recorded an item before arrival. It is still uninvoiced and eligible for undo. Which action on the posted purchase receipt corrects it?","Undo Receipt posts a corrective entry for the uninvoiced receipt."],
      ["medium",1,"A simple-location sales order was shipped in error. The shipment line is uninvoiced and eligible for undo. Which posted-document action reverses it?","Undo Shipment creates the corrective posting for the shipment line."],
      ["medium",2,"A mistaken G/L entry originated in a general journal, has never been reversed and meets reversal requirements. Which ledger action offsets it?","Reverse Transaction creates the opposite entry for the eligible journal transaction."],
      ["hard",3,"A customer was already invoiced and paid for an item that is now being returned. Which financial action handles the customer credit?","A credit memo records the reversal of an invoiced sale and preserves the posted history.","sales-how-process-sales-returns-cancellations"],
    ]);

  topic("operations", "combine-receipts", "purchasing-how-to-combine-receipts",
    ["Get Receipt Lines","Receive the purchase orders first","Use separate invoices for the currencies","Create a purchase credit memo"], [
      ["medium",0,"A single vendor invoice lists eligible lines from three posted purchase receipts in the same currency. Which invoice action selects them?","Get Receipt Lines brings posted, uninvoiced receipt lines onto the invoice."],
      ["medium",1,"A buyer wants to use Get Receipt Lines to combine two deliveries, but neither has been received in Business Central. What must happen before that action can list them?","Only posted receipts can supply receipt lines to the invoice."],
      ["hard",2,"Two posted receipts from one vendor are in different currencies. How should the buyer bill them using receipt-line combination?","A combined purchase invoice requires receipts from the same vendor in the same currency."],
      ["hard",3,"An already posted purchase invoice combining multiple receipts needs a financial correction. What process is available for this combined invoice?","A credit memo handles corrections to an invoice created from combined receipts."],
    ]);

  topic("operations", "recurring-purchases", "purchasing-how-work-recurring-purchase-lines",
    ["Recurring purchase lines","Assign the recurring lines to the vendor","Calculate pricing on the actual document","Get Recurring Purchase Lines"], [
      ["easy",0,"Each order for cleaning supplies uses the same group of purchase lines. What reusable setup can store that group?","Recurring purchase lines define a reusable collection of line details."],
      ["medium",1,"The reusable purchase line group exists but must become available on documents for a specific supplier. What setup step remains?","The group must be assigned to the vendor that will use it."],
      ["hard",2,"A buyer wants to hard-code a vendor’s unit prices directly into the recurring purchase line definition. How are those prices actually determined?","Purchase prices and discounts are calculated on the purchase document when the lines are inserted."],
      ["medium",3,"The vendor already has a standard line group with manual insertion. Which action inserts it into the current purchase document?","Get Recurring Purchase Lines retrieves the groups assigned to the vendor."],
    ]);

  topic("operations", "blanket-orders", "sales-how-to-create-blanket-sales-orders",
    ["Blanket sales order","Blanket purchase order","Create an ordinary order for the release quantity","Post the ordinary order"], [
      ["easy",0,"A customer commits to buy 1,200 units over the year and will request several separate shipments. What holds the customer agreement?","A blanket sales order records the framework for multiple releases."],
      ["easy",1,"The company commits to buy raw material from a supplier in several future installments. What holds the supplier agreement?","A blanket purchase order records a long-term buying agreement."],
      ["medium",2,"A customer calls off 80 units from its blanket agreement. What should the seller create to fulfill the call-off?","An ordinary sales order for the released quantity handles shipment and invoicing."],
      ["hard",3,"An order generated from a blanket sales agreement is complete and needs to update the fulfilled quantities on the agreement. Which posting should staff perform?","Posting the linked ordinary order updates the quantities tracked on the blanket order."],
    ]);

  topic("operations", "sales-offers", "sales-how-make-offers",
    ["Sales quote","Make Order","Make Invoice","Contact"], [
      ["easy",0,"A sales representative wants to document offered products, prices and terms before a prospect accepts. Which document fits?","A quote records a proposed sale and its terms."],
      ["medium",1,"A customer accepts a quote for goods that will ship over several deliveries. Which conversion prepares the right document for fulfillment?","Make Order carries the offer into a sales order, which supports partial shipments."],
      ["medium",2,"An accepted service quote can be invoiced immediately, with no separate shipment process needed. Which quote action creates its billing document?","Make Invoice converts the offer directly into a sales invoice."],
      ["medium",3,"A salesperson wants to quote a prospect that has no customer card yet. Which existing kind of master record can identify that prospect on the quote?","Sales quotes can be made for contacts before they become customers."],
    ]);

  topic("operations", "sales-quantities", "sales-how-sell-products",
    ["Qty. to Ship","Qty. to Invoice","Quantity Shipped","Quantity Invoiced"], [
      ["easy",0,"A seller promises 50 chairs but is shipping just 12 today. Which field should be set to 12 before posting shipment?","Qty. to Ship controls the current shipment quantity."],
      ["medium",1,"Thirty units have shipped, but only ten of those should now be billed. Which field controls this invoice posting?","Qty. to Invoice determines how many eligible units this posting bills."],
      ["medium",2,"A warehouse manager wants the cumulative number of units already dispatched for an order line. Which field should she inspect?","Quantity Shipped reflects posted shipments for the line."],
      ["hard",3,"A customer disputes how many units have actually been billed on a partially fulfilled order. Which cumulative order-line field answers this?","Quantity Invoiced records the units already invoiced, independently of the next proposed invoice."],
    ]);

  topic("operations", "availability-analysis", "inventory-how-availability-overview",
    ["Quantity on Hand","Projected Available Balance","Item Availability by Event","Item Availability by Location"], [
      ["easy",0,"A buyer wants today’s physical book quantity based only on posted item ledger entries. Which figure should she inspect?","Quantity on Hand reflects posted movements."],
      ["hard",1,"There are 24 units on hand, 12 scheduled to arrive and 19 in gross requirements. Which availability measure would be 17 after those events?","Projected available balance adds scheduled receipts and subtracts requirements."],
      ["medium",2,"A customer may be short on Wednesday but fully covered by a Friday receipt. Which view shows the sequence of individual supply and demand changes?","Availability by Event shows dated transactions that change availability."],
      ["medium",3,"A customer can collect from either of two depots. Which availability view compares their separate stock positions?","Availability by Location separates balances by site."],
    ]);

  topic("operations", "combine-sales-shipments", "sales-how-to-combine-shipments-on-a-single-invoice",
    ["Get Shipment Lines","Combine Shipments batch job","Same customer and currency","Posted, uninvoiced quantities"], [
      ["medium",0,"A clerk created a sales invoice for an eligible customer and wants to select individual lines from posted shipments. Which invoice action should be used?","Get Shipment Lines offers posted shipment lines that can still be invoiced."],
      ["medium",1,"Billing should automatically create invoices from eligible shipments for customers configured for combined invoicing. Which batch job should finance run?","Combine Shipments automates creation of combined invoices for qualifying shipments."],
      ["hard",2,"A clerk wants to combine eligible shipments from two sales orders. Which customer and currency relationship is required?","The shipments must belong to the same customer and use the same currency."],
      ["easy",3,"A shipping clerk asks which units can be selected for a combined shipment invoice. Which state qualifies?","The units must already be shipped and still open for invoicing."],
    ]);

  topic("operations", "sales-recurring-lines", "sales-how-work-standard-lines",
    ["Manual","Automatic","Always Ask","Create Recurring Sales Invoices"], [
      ["medium",0,"A customer’s standard lines should only be inserted when the clerk explicitly retrieves them. Which insertion setting fits?","Manual leaves the decision and retrieval action to the clerk."],
      ["medium",1,"A single recurring sales line group should be inserted immediately on eligible new invoices for one customer. Which insertion option fits?","Automatic inserts the only applicable group without a selection."],
      ["hard",2,"A customer has one applicable standard line group. The clerk must still be prompted to decide whether to use it. Which option should be selected?","Always Ask offers a choice even when there is only one matching group."],
      ["medium",3,"Recurring sales lines have been assigned to multiple customers. Which batch action can generate their periodic sales invoices?","Create Recurring Sales Invoices builds eligible invoices from the assigned standard lines."],
    ]);

  topic("operations", "document-status", "ui-document-status",
    ["Open","Released","Pending Approval","Pending Prepayment"], [
      ["easy",0,"A released order needs its item lines changed. Which status should it have after the clerk uses Reopen?","Reopening restores Open status and allows the lines to be edited."],
      ["easy",1,"A sales order is complete and handed to the next processing stage, but no shipment or invoice has been posted. Which status describes this handoff?","Released indicates readiness for subsequent processing."],
      ["medium",2,"A purchase order was submitted to its manager through an enabled approval workflow and is waiting for a decision. Which status is expected?","The document remains Pending Approval while it awaits approval."],
      ["hard",3,"Prepayment checking is enabled. The required prepayment invoice was posted but its balance is still unpaid. Which document status can reflect that condition?","Pending Prepayment covers outstanding required prepayments when checking is enabled."],
    ]);

  topic("operations", "purchase-correction", "purchasing-how-correct-cancel-unpaid-purchase-invoices",
    ["Correct","Cancel","Create a purchase credit memo manually","Show Corrective Credit Memo"], [
      ["medium",0,"An eligible unpaid standalone purchase invoice has the wrong expense line. Which action reverses it and creates an editable replacement invoice?","Correct posts a reversing credit memo and creates a new draft purchase invoice."],
      ["medium",1,"An eligible unpaid purchase invoice was entered twice. Which posted invoice action voids the duplicate without creating a replacement invoice?","Cancel posts a corrective credit memo and marks the original canceled."],
      ["hard",2,"A vendor invoice was paid before the buyer discovered a billing error. Which document should the buyer use to reverse the affected purchase?","A paid invoice requires a separate purchase credit memo for the correction."],
      ["easy",3,"An auditor is viewing a canceled purchase invoice and wants the linked reversing document. Which action opens it?","Show Corrective Credit Memo opens the posted credit memo that voided the invoice."],
    ]);

  topic("operations", "sales-credit", "sales-how-correct-cancel-sales-invoice",
    ["Correct","Cancel","Create Corrective Credit Memo","Post a manually prepared sales credit memo"], [
      ["medium",0,"An eligible unpaid standalone sales invoice for services needs a replacement with corrected quantities. Which posted invoice action creates the replacement draft?","Correct reverses the original invoice and creates a new invoice for editing.","sales-how-correct-cancel-sales-invoice"],
      ["medium",1,"An eligible unpaid standalone service invoice was issued in error and no replacement is needed. Which action immediately reverses it?","Cancel creates and posts a corrective credit memo against the original."],
      ["hard",2,"Billing wants a credit document copied from the posted sales invoice but must review and edit it before posting. Which action supplies an editable draft?","Create Corrective Credit Memo prepares the credit document and allows review before posting."],
    ]);

  topic("operations", "prepayment-actions", "finance-invoice-prepayments",
    ["Post a sales prepayment invoice","Post a purchase prepayment invoice","Post an additional prepayment invoice","Issue a prepayment credit memo"], [
      ["easy",0,"A seller requires a deposit for a custom order before starting work. What should it post from the sales order to bill the deposit?","A sales prepayment invoice bills the advance against the order."],
      ["easy",1,"A supplier requires an invoiced deposit before production begins. What should the buyer post against the purchase order?","A purchase prepayment invoice records the supplier’s advance billing."],
      ["medium",2,"Items are added to an order after the first prepayment invoice. The agreed deposit requirement has increased. How should the extra deposit be billed?","An additional prepayment invoice can bill the increase on the same order."],
      ["hard",3,"A buyer must delete an order line for which a prepayment has already been invoiced. What must happen first?","The prepayment must be reversed through a prepayment credit memo before the line is deleted."],
    ]);

  topic("operations", "deferral-results", "finance-how-defer-revenue-expenses",
    ["300","600","900","1,200"], [
      ["medium",0,"A posted annual maintenance sale of 3,600 is fully deferred across twelve equal periods. What revenue is recognized per period?","Equal allocation divides 3,600 by twelve, giving 300."],
      ["hard",2,"A 2,400 purchase line has 75 percent deferred equally over two periods. What expense does each scheduled period recognize?","The deferred pool is 1,800. Each of two equal periods recognizes 900."],
      ["hard",1,"An invoice line for 2,400 has 75 percent deferred. What amount is outside the deferral schedule and recognized immediately?","The immediate 25 percent of 2,400 is 600."],
      ["hard",3,"A fully deferred 1,800 sale uses three equal recognition periods. Immediately after the first period’s recognition, what balance is still deferred?","One 600 installment has been recognized. The remaining deferred balance is 1,200."],
    ]);

  topic("operations", "cash-application", "receivables-how-apply-sales-transactions-manually",
    ["Apply Entries","Unapply Entries","Amount to Apply","Post Application"], [
      ["easy",0,"A receipt was posted on account and the customer later identifies the open invoices it covered. Which ledger action starts matching the posted entries?","Apply Entries starts application from the customer ledger."],
      ["hard",1,"A receipt posted to the correct bank and customer was matched to the wrong invoice. What should the accountant do before matching it correctly?","Unapply Entries reverses the incorrect settlement while retaining the original receipt."],
      ["medium",2,"A posted 900 receipt should settle exactly 250 of one selected invoice. Which application value should be set to 250?","Amount to Apply controls how much is settled on the particular entry."],
      ["medium",3,"A clerk has selected the invoice and payment in the customer ledger application window. Which action commits the selected application?","Post Application records the settlement between the selected entries."],
    ]);

  topic("operations", "bank-reconcile", "bank-how-reconcile-bank-accounts-separately",
    ["Match Automatically","Match Manually","Post the missing bank charge and match it","Leave the outstanding payment unmatched"], [
      ["easy",0,"Most bank statement lines have clear matching internal entries. Which reconciliation action can propose matches in bulk?","Match Automatically compares statement and bank ledger data to propose matches."],
      ["medium",1,"A statement transaction and a bank ledger entry are confirmed to be the same payment although their descriptions differ enough to defeat matching. What should the accountant use?","Manual matching lets the accountant explicitly pair the entries."],
      ["hard",2,"A service fee appears on the bank statement. The company confirms no entry for the fee exists in its books. How should the accountant reconcile it?","Recording the missing fee creates the bank ledger entry needed for a valid match."],
      ["hard",3,"A valid payment was posted in the bank ledger on the last day of the month but will only clear on next month’s statement. What should happen to it in this reconciliation?","An uncleared payment remains outstanding until the statement that contains it."],
    ]);

  topic("operations", "dimension-corrections", "finance-troubleshooting-correcting-dimensions",
    ["Correct Dimensions","Validate Dimension Changes","Dimension Corrections history","General ledger entries only"], [
      ["medium",0,"A valid posted G/L transaction has the wrong department. The amount and account are correct. Which action starts a dimension-only correction?","Correct Dimensions can update dimension assignments for selected G/L entries."],
      ["hard",1,"A large dimension correction is drafted. The accountant wants to check restrictions before running the correction. Which action should she use?","Validation checks the proposed dimension changes before execution."],
      ["medium",2,"A reviewer needs to see previously run dimension corrections and their status. Where can she trace the corrections?","The Dimension Corrections history records the correction runs."],
      ["hard",3,"A department code was corrected on a G/L entry created from a customer invoice. Which records does the dimension correction itself update?","Dimension correction operates on G/L entries. Related subledger entries retain their original dimension information."],
    ]);

  topic("operations", "exchange-adjustments", "finance-how-update-currencies",
    ["Unrealized gain of 100 LCY","Unrealized loss of 100 LCY","Realized gain of 100 LCY","Realized loss of 100 LCY"], [
      ["hard",0,"An unpaid foreign invoice owed by a customer was recorded at 1,000 LCY and is worth 1,100 LCY at closing. What does remeasurement generate?","The receivable increased by 100 in local value while still open, creating an unrealized gain."],
      ["hard",1,"An unpaid supplier liability carried at 1,000 LCY is remeasured to 1,100 LCY. What exchange difference does the adjustment recognize?","The outstanding liability increased by 100, producing an unrealized loss."],
      ["medium",2,"An invoice owed to a supplier was recorded at 1,000 LCY and settled for 900 LCY. There were no interim adjustments. What results?","Paying 100 less than the recorded liability produces a realized gain."],
      ["medium",3,"A foreign customer invoice originally worth 1,000 LCY settles for 900 LCY. There were no interim adjustments. What results?","The settled receivable yielded 100 less in local currency, creating a realized loss."],
    ]);

  topic("operations", "asset-transactions", "fa-how-depreciate-amortize",
    ["Acquisition Cost","Calculate Depreciation","Post the depreciation journal lines","Disposal"], [
      ["easy",0,"Finance receives a new machine and must record the amount capitalized into the asset book. Which FA posting type represents the initial capital cost?","Acquisition Cost establishes the asset’s recorded cost basis.","fa-how-acquire"],
      ["medium",1,"The accountant wants the system to prepare periodic depreciation entries for a set of assets through a selected date. Which batch action should run?","Calculate Depreciation calculates book-specific amounts and suggests journal lines."],
      ["medium",2,"Calculated depreciation is sitting in the Fixed Asset G/L Journal and finance has checked the amounts. What completes recognition in the ledger?","The suggested lines must be posted to record the depreciation."],
      ["easy",3,"A company sells its machine and needs to remove its book value and recognize the gain or loss. Which FA posting type records this event?","Disposal records the asset’s derecognition and financial result.","fa-how-dispose-retire"],
    ]);

  topic("operations", "disposal-decisions", "fa-how-dispose-retire",
    ["Record a gain of 2,000","Record a loss of 2,000","Record both disposal and acquisition","Split the asset before disposing of the component"], [
      ["medium",0,"A vehicle cost 20,000 and has 8,000 accumulated depreciation. It sells for 14,000 with no selling costs. What is the disposal result?","Proceeds of 14,000 exceed the 12,000 book value by 2,000."],
      ["hard",1,"A press cost 20,000 and has 8,000 accumulated depreciation. It sells for 10,000 with no selling costs. What is the disposal result?","Book value is 12,000, so proceeds of 10,000 leave a loss of 2,000."],
      ["hard",2,"An old asset is traded in as part payment for a new machine. Which events must be recorded in the asset books?","The old asset leaves the books and the new asset is acquired. Both events must be recorded."],
      ["hard",3,"A single fixed asset card covers two machines and only one is to be sold. What preparatory action supports the partial disposal?","Splitting the asset isolates the portion to be disposed of."],
    ]);

  topic("operations", "transfer-process", "inventory-how-transfer-between-locations",
    ["Transfer order with an in-transit location","Post the transfer shipment","Post the transfer receipt","Item reclassification journal"], [
      ["easy",0,"Stock travels overnight between two sites and dispatch and arrival must be recorded separately. What document and routing fit?","A transfer order with an in-transit location supports two-stage transfer tracking."],
      ["medium",1,"A truck has departed but the destination has not received the goods. What should be posted on a two-stage transfer?","Posting shipment moves the goods from the source location to in-transit stock."],
      ["medium",2,"A shipped two-stage transfer has arrived and passed the destination’s receiving check. What completes the transfer into the destination?","Posting receipt moves the goods out of transit and into the destination location."],
      ["hard",3,"Legacy stock is held at a blank location code and should be reclassified to a named simple location. Which transaction can handle this movement?","An item reclassification journal supports moves from a blank location, which a transfer order does not support."],
    ]);

  topic("operations", "count-documents", "inventory-how-count-inventory-with-documents",
    ["Physical inventory order","Physical inventory recording","Finish the recording","Post the finished physical inventory order"], [
      ["easy",0,"An inventory supervisor wants one parent document organizing all counts at a simple location. What should she create?","The physical inventory order organizes the counting project and its expected quantities."],
      ["medium",1,"Three employees should count different item groups under one physical inventory order. Which child document gives each a separate count sheet?","Multiple recordings can be created for the same order and assigned to different counters."],
      ["medium",2,"An employee has entered actual counts on the recording. What transfers those counted quantities back to the order?","Finishing the recording transfers its counted quantities to the parent order."],
      ["hard",3,"All recordings and the inventory order are finished. Which action actually adjusts the item ledger for the count differences?","Posting the completed order records the differences between expected and counted quantities."],
    ]);

  topic("operations", "inventory-cost-control", "finance-how-to-post-inventory-costs-to-the-general-ledger",
    ["Value entries","Post Inventory Cost to G/L","Automatic Cost Posting","Inventory - G/L Reconciliation"], [
      ["easy",0,"A controller wants to inspect the monetary inventory records from which inventory cost is posted to the G/L. Which entries supply those amounts?","Value entries record the monetary effects of inventory transactions."],
      ["medium",1,"Inventory costs have already been adjusted. Automatic cost posting is off. Which batch job takes the unposted inventory values into the general ledger?","Post Inventory Cost to G/L posts the outstanding value-entry amounts."],
      ["medium",2,"Finance wants inventory costs to post to G/L accounts automatically as inventory transactions post. Which setting should it enable?","Automatic Cost Posting controls automatic transfer of inventory value effects to the G/L."],
      ["hard",3,"Finance suspects inventory valuation and the inventory G/L control accounts disagree. Which reconciliation view compares inventory and G/L amounts?","Inventory - G/L Reconciliation compares amounts and helps identify differences between the two."],
    ]);

  topic("operations", "item-journal-use", "inventory-how-count-adjust-reclassify",
    ["Positive adjustment","Negative adjustment","Item reclassification journal","Physical inventory counting period"], [
      ["easy",0,"A simple warehouse finds company-owned items omitted from stock during a known setup error. It has authorized a one-time increase independent of purchasing. Which item journal entry type adds units?","A positive adjustment raises the on-hand quantity without a purchase."],
      ["medium",1,"Damaged goods have been scrapped and approved for removal from stock, with no customer sale. Which item journal entry type reduces the balance?","A negative adjustment records the inventory decrease."],
      ["medium",2,"A lot’s identity was entered incorrectly. The items still exist in the same quantity, but the lot number needs to change. Which journal supports that correction?","An item reclassification journal can move tracking from the old lot to the new lot without a net quantity change."],
      ["hard",3,"High-value parts must be counted several times a year and other parts only annually. What should be assigned to items to drive that cycle counting?","Physical inventory counting periods specify how often an item is due for counting."],
    ]);

  topic("operations", "payment-runs", "payables-make-payments",
    ["Payment Journal","Bank account as balancing account","Apply Entries on the vendor payment","Post the payment journal"], [
      ["easy",0,"A company is paying supplier invoices by bank transfer. Which journal is optimized for recording these outgoing payments?","The payment journal is designed for outgoing payments and refunds."],
      ["medium",2,"A new supplier payment should immediately settle specific vendor invoices. Which step identifies the entries covered by the payment before posting?","Applying the journal line identifies the open vendor documents that the payment settles."],
    ]);

  topic("operations", "inventory-cost-forwarding", "design-details-cost-adjustment",
    ["Adjust Cost - Item Entries","Post Inventory Cost to G/L","Calculate Inventory","Revalue the currency exchange rate"], [
      ["hard",0,"A late item charge raises the cost of an inbound receipt after units from that receipt have been sold. Which process forwards the change to the applied sale?","Cost adjustment carries inbound cost changes forward to the outbound entries that consumed the inventory."],
    ]);

  topic("trade", "supplier-order-address", "application/base-application/table/microsoft.purchases.vendor.order-address",
    ["Vendor order address","Vendor remit-to address","Company bank address","Customer ship-to address"], [
      ["medium",0,"A supplier takes orders at two branches, each with a different purchasing contact. Which related vendor record should the buyer configure for each branch?","An order address stores a vendor’s alternate order-from location and contact."],
    ]);

  topic("trade", "delivery-address", "application/base-application/table/microsoft.sales.customer.ship-to-address",
    ["Company location","Customer ship-to address","Vendor order address","Customer statement address"], [
      ["medium",1,"A chain pays its invoices centrally but requests delivery to several permanent stores. Where should sales maintain the stores as selectable delivery destinations?","Ship-to addresses store alternate delivery destinations for a customer."],
    ]);

  topic("finance", "customer-bank-mandate", "finance-collect-payments-with-sepa-direct-debit",
    ["Customer bank account","SEPA direct debit mandate","Vendor payment journal","Company bank posting group"], [
      ["easy",0,"A customer authorizes direct debits against a particular IBAN. Which customer-related record stores the bank account used by the mandate?","A mandate references the customer’s bank account for collections."],
      ["hard",1,"The customer bank account and company export format exist. What captures the customer’s consent and validity details for collecting payments from the account?","The SEPA direct debit mandate records the collection authorization against the customer and bank account."],
    ]);

  topic("finance", "account-subcategories", "bi-account-categories",
    ["Add an account subcategory and map the accounts","Create another built-in major account category","Change the local currency","Change the account number series"], [
      ["medium",0,"Finance wants separate cash and inventory subsections under Assets in its category-based balance sheet. How should the chart be mapped?","User-defined subcategories provide finer groupings beneath the major categories."],
    ]);

  topic("operations", "stock-documents", "inventory-how-count-inventory-with-documents",
    ["Inventory receipt","Inventory shipment","Purchase return order","Transfer receipt"], [
      ["easy",0,"A warehouse needs a numbered inventory document for an approved positive stock adjustment that involves no vendor. Which document records it?","An inventory receipt increases stock independently of purchasing."],
      ["medium",1,"An insurer requires a posted, printable inventory document for writing off goods destroyed in a flood. There is no sale or vendor return. What should the warehouse post?","An inventory shipment records a documented stock write-off."],
    ]);

  topic("operations", "find-postings", "ui-find-entries",
    ["Find Entries","Edit in Excel","Posting Preview","Report Layouts"], [
      ["medium",0,"A consultant has the posting date and document number of an already posted transaction. Which tool can locate related documents and ledger entries across tables?","Find Entries searches for related posted records using shared identifying information."],
    ]);

  topic("operations", "gl-revaluation", "finance-revalue-account-balances",
    ["Revalue the G/L account’s source-currency balance","Recalculate customer payment discounts","Reclassify the inventory entry","Unapply the vendor payment"], [
      ["hard",0,"A foreign-currency deposit is tracked directly on a balance-sheet G/L account with source currency tracking. It has no customer, vendor or bank ledger. How should finance bring its local value up to date at the reporting date?","G/L balance revaluation uses the tracked source-currency balance to recognize the rate change directly on that account."],
    ]);

  return questions;
})();

if (typeof module !== "undefined" && module.exports) module.exports = ExamMB800;
