/* Original MB-820 practice cases. Preserve case order within each topic for saved history. */
const ExamMB820 = (() => {
  const bank = [];
  const learn = 'https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/';

  function topic(area, key, objective, reference, choices, cases) {
    cases.forEach(([difficulty, correct, prompt, why, caseReference = reference], index) => {
      const source = caseReference.startsWith('https://') ? caseReference : learn + caseReference;
      bank.push({id: '820-' + key + '-' + (index + 1), exam: '820', area, objective,
        difficulty, prompt, choices: choices.slice(), correct, why, source});
    });
  }

  topic("design", "core", "Extend the core solution", "developer/devenv-extension-object-overview",
    ["Table extension","Page extension","Report extension","Enum extension"], [
      ["easy",0,"An existing item record needs a persisted inspection date. Which extension object owns its storage?","A table extension adds fields to the original table's record structure."],
      ["medium",1,"A field already exists on Customer. Which extension object places it beside Name on the existing Customer Card?","The page extension changes the card's layout and can bind a new control to the field."],
      ["medium",2,"A posted invoice printout needs a new dataset column while retaining its original report ID. Which object supplies it?","A report extension can add columns to an extensible report's dataset."],
      ["easy",3,"A partner must add a value to an existing extensible shipment-status type. Which object declares it?","An enum extension contributes a value to the existing enum."]
    ]);

  topic("design", "offer", "Differentiate app types", "developer/readiness/readiness-checklist-e-industries-categories-apptype",
    ["A Connect app offer","An add-on app offer","A per-tenant extension deployment","A user personalization"], [
      ["easy",0,"A freight service keeps its logic and data outside Business Central and connects through the standard API. Which Marketplace offer type fits?","Connect apps link Business Central to an external service where the functionality lives."],
      ["medium",1,"A publisher sells new AL tables, pages and posting logic to many tenants. Which distribution choice fits this product?","An add-on packages functionality that runs inside Business Central."],
      ["hard",1,"A warehouse offering calls a carrier API but requires substantial new AL workflows in Business Central. How should the publisher classify it?","Microsoft recommends an add-on when the solution requires substantial AL development, even if an external integration is involved."]
    ]);

  topic("design", "layers", "Assess the application architecture", "developer/devenv-system-application-overview",
    ["System Application","Business Foundation","Base Application","A partner extension"], [
      ["easy",0,"Which application layer supplies reusable, ERP-independent technical modules?","The System Application provides technical functionality shared across applications."],
      ["medium",1,"Microsoft separates an ERP-related capability reused across domains from ERP-independent infrastructure. Which layer is designated for the shared ERP functionality?","Business Foundation contains cross-domain ERP functionality."],
      ["medium",2,"Which application would you inspect first for Microsoft's standard sales and purchasing business processes?","The Base Application contains the core domain application that uses the underlying shared modules.","https://learn.microsoft.com/en-us/dynamics365/business-central/application/base-application/module/base-application"]
    ]);

  topic("design", "lifecycle", "Plan update compatibility", "developer/devenv-customization-update-lifecycle",
    ["Test the business process in a preview sandbox","Fix the extension and provide upgrade code as needed","Configure notification recipients in the administration center","Install a compatible version to recover access to retained data"], [
      ["medium",0,"The preview compatibility check passed. How can the publisher determine whether its custom posting produces the intended ledger entries on the next version?","Technical compatibility checks do not exercise the business outcome. Run a representative posting in a preview sandbox."],
      ["easy",2,"Who receives automated per-tenant incompatibility notices depends on which setup step?","The service sends these messages to the administration center's configured notification recipients."],
      ["hard",3,"An enforced update uninstalled an incompatible extension. Its data was retained. What restores the extension's access to that data?","A compatible version can be installed after the update and use the retained extension data."],
      ["hard",1,"A notification identifies a removed dependency, and the correction requires reorganizing stored fields. What work belongs to the publisher?","The publisher maintains compatibility and supplies the data upgrade logic required by its schema changes."]
    ]);

  topic("design", "preview", "Plan update validation environments", "administration/preview-environments",
    ["Create a sandbox at the preview version","Update a representative existing sandbox to the preview","Inspect the administration center's Operations page","Wait for the public preview period to start"], [
      ["easy",0,"A developer wants a fresh environment to explore the next major release without copying a tenant. What should they provision?","A new sandbox can be created directly at a version marked Preview."],
      ["hard",1,"A team must see whether an upgrade preserves the setup and extensions already present in its test company. Which preview route exercises that transition?","Updating an existing sandbox tests the actual transition with its data and installed extensions."],
      ["medium",2,"Nobody received a completion email for a preview-version sandbox update. Where can the admin see the operation details?","Preview update operations are recorded in Operations, and the service does not send the usual update emails for them."],
      ["medium",3,"A team is looking for the next major preview in the sandbox update list before the announced preview window. What must happen first?","A preview version becomes available for scheduling only after its preview period starts."]
    ]);

  topic("design", "validation", "Validate Marketplace submissions", "developer/devenv-checklist-submission",
    ["Digitally sign the .app package","Reconcile the manifest with the Marketplace offer","Run AppSourceCop","Provide XLIFF translations"], [
      ["easy",0,"A compiled Marketplace package lacks a signature. Which action addresses this validation requirement?","The technical checklist requires the submitted .app file to be digitally signed."],
      ["medium",1,"A signed package names a different publisher from the offer description. Which correction addresses the mismatch?","The checklist requires the manifest's name, publisher and version to match the offer."],
      ["easy",2,"Which local check targets AL rules specific to publishing on Marketplace?","Microsoft recommends AppSourceCop to identify code validation issues before submission."],
      ["medium",3,"A partner put all translated captions in an internal spreadsheet. Which artifact supplies those translations in the submitted extension?","Business Central uses XLIFF files for Marketplace app translations."]
    ]);

  topic("design", "scope", "Differentiate online and on-premises extension targets", "developer/devenv-compilation-scope-overview",
    ["Use the Cloud compilation target","Use the OnPrem compilation target","Replace the on-premises-only dependency","Separate deployment-specific functionality into another extension"], [
      ["easy",1,"An extension is exclusively for a customer's on-premises server and must call a local .NET assembly. Which target allows this?","The OnPrem target permits AL features that are restricted to on-premises deployments."],
      ["medium",0,"A build should reject references unavailable to an extension for Business Central online. Which target enforces that restriction?","The Cloud target enforces the API surface supported in the cloud."],
      ["hard",2,"A product must ship unchanged to online tenants. The build rejects a required call with Scope OnPrem. How can the developer preserve cloud eligibility?","A cloud extension needs a cloud-supported implementation of that requirement."],
      ["hard",3,"A vendor wants one cloud-compatible core plus an optional adapter for local .NET installations. Where should it put the adapter?","A separate OnPrem extension can depend on the cloud-compatible core without making the core depend on restricted APIs."]
    ]);

  topic("design", "dependencies", "Analyze application dependencies", "developer/app-faq-dependencies-libraries",
    ["Use a library app without its own Marketplace offer","Depend on an app with its own Marketplace offer","Increase the required library version in the main app manifest","Let the service install prerequisites before the main app"], [
      ["medium",0,"Three offerings share licensing code that customers have no reason to discover or install separately. How should the publisher package the code?","A library app shares common code without a separate Marketplace offer."],
      ["medium",1,"Warehouse Plus requires Inventory Core, a product customers also buy and install on its own. How should the publisher model Inventory Core in the offer?","A dependency app can have its own offer while also serving as a prerequisite for another app."],
      ["hard",2,"The publisher released a library update, but tenants upgrading the main app kept an older compatible library. What makes the new library version mandatory?","The service upgrades the library when the main app declares a minimum version above the one installed."],
      ["medium",3,"A customer installs a Marketplace app into an environment missing its declared library. How should prerequisite installation normally proceed?","The service walks the dependencies and installs required libraries before installing the requested app."]
    ]);

  topic("deploy", "start", "Configure an AL development environment", "developer/devenv-get-started",
    ["Install the AL Language extension in Visual Studio Code","Run AL: Go! in a new folder","Download symbols for the configured environment","Run Without Debugging against the sandbox"], [
      ["easy",0,"A clean Visual Studio Code installation cannot recognize AL commands or syntax. What should the developer install?","The AL Language extension supplies the compiler integration, language services and AL commands."],
      ["easy",1,"Which command scaffolds the initial project, including app.json and launch.json?","AL: Go! generates the starter project files."],
      ["medium",2,"The project targets the right sandbox, but its cache has no definitions for the base application. What should the developer retrieve?","The compiler needs the symbols for objects supplied by the target application."],
      ["medium",3,"A developer wants to publish and open the sample on the sandbox without stopping at breakpoints. Which editor action fits?","Run Without Debugging builds and deploys the project without starting an interactive debug session."]
    ]);

  topic("deploy", "manifest", "Manage extension configuration files", "developer/devenv-json-files",
    ["id","version","dependencies","application"], [
      ["easy",0,"Which manifest field contains the GUID identifying the extension?","The id field holds the extension's unique identifier."],
      ["medium",1,"An existing app is being released again with changed code. Which app.json value identifies the new package revision?","The version field distinguishes releases of the same application."],
      ["hard",2,"The app requires a partner library at version 2.1 or later. Which field can express that minimum with the partner's identity?","An entry in dependencies records the required package and its minimum compatible version."],
      ["medium",3,"For a modern Business Central app, which manifest setting expresses the dependency on Microsoft's application package containing the base and system apps?","The application property supplies the required application package version."]
    ]);

  topic("deploy", "workspace", "Manage projects and references", "developer/devenv-work-workspace-projects-references",
    ["Open a multi-root workspace","Update the dependency declaration","Download missing external symbols","Build the changed dependency and its dependents"], [
      ["easy",0,"A developer has two AL project folders and wants both in one editor window. Which setup meets this goal?","A multi-root workspace can contain multiple AL project folders."],
      ["medium",1,"Both projects are open, yet one is an unrelated app as far as the consumer's manifest is concerned. What establishes the package relationship?","The consuming project must declare the package as a dependency."],
      ["medium",2,"One referenced package belongs to another vendor and has no source project in this workspace. How should its definitions become available?","Symbols for external dependencies can be downloaded from the configured environment."],
      ["hard",3,"A local library's public parameter type changed. Which build verifies the effect on the applications calling it?","Rebuilding dependents against the changed library exercises the new public contract."]
    ]);

  topic("deploy", "namespace", "Manage namespaces", "developer/devenv-namespaces-overview",
    ["Declare a namespace at the start of the AL file","Add a using directive","Use the fully qualified object name","Preserve the published namespace"], [
      ["easy",0,"A team wants every object declared in one file to belong to its Shipping area. Where should it declare that grouping?","A single namespace declaration at the beginning applies to all objects in the file."],
      ["easy",1,"A uniquely named object in another namespace is used repeatedly. What imports the namespace for short references?","A using directive brings names from the specified namespace into scope."],
      ["hard",2,"Two imported namespaces each define an object with the same short name. How can the caller unambiguously reference one?","The full namespace and object name identify the desired symbol."],
      ["hard",3,"A maintainer plans to rename a namespace in a released library. Which choice preserves compatibility with existing callers?","A namespace change breaks code that refers to the published namespace."]
    ]);

  topic("deploy", "analyzer", "Enable code analysis", "developer/devenv-using-code-analysis-tool",
    ["CodeCop","AppSourceCop","PerTenantExtensionCop","UICop"], [
      ["easy",0,"Which built-in analyzer checks general AL coding guidelines?","CodeCop implements Microsoft's AL coding rules."],
      ["medium",1,"Which analyzer targets rules specific to a Business Central Marketplace extension?","AppSourceCop checks requirements for apps distributed through Marketplace."],
      ["medium",2,"A customer commissions an extension for its own tenant. Which analyzer targets the rules for that delivery model?","PerTenantExtensionCop checks rules specific to per-tenant extensions."],
      ["easy",3,"Which analyzer should a developer select for Business Central client interface guidelines?","UICop focuses on the user interface."]
    ]);

  topic("deploy", "debugger", "Debug AL in Visual Studio Code", "developer/devenv-debugging",
    ["Set a breakpoint on the statement","Configure breakOnRecordWrite","Set breakOnError to ExcludeTry","Check the dependency's allowDebugging policy"], [
      ["easy",0,"A calculation fails only after execution reaches a known line. How can the developer pause there to inspect variables?","A breakpoint suspends execution when the selected statement is reached."],
      ["hard",1,"A sandbox record changes in an unknown code path. Which debugging setting can stop as the change is about to occur?","breakOnRecordWrite lets the debugger break on database write operations."],
      ["hard",2,"Expected failures inside try methods keep interrupting a debug session. How can other errors still break into the debugger?","ExcludeTry suppresses error breaks inside try functions while preserving other error breaks."],
      ["medium",3,"The debugger reaches a partner codeunit but will not step into its implementation. Which publisher-controlled setting should be checked?","Debugging external extension code requires its resource exposure policy to allow debugging."]
    ]);

  topic("deploy", "snapshot", "Implement snapshot debugging", "developer/devenv-snapshot-debugging",
    ["Place a snappoint in deployed AL code","Match local symbols to the server build","Finish and download the recording","Inspect the downloaded snapshot offline"], [
      ["easy",0,"Which action selects a line for collecting variable state during a snapshot session?","A snappoint identifies a location where the snapshot debugger records state without pausing execution."],
      ["hard",1,"A tenant updated overnight, and recorded locations no longer line up with the local source. What should be reconciled first?","The deployed version and debugging symbols must match for reliable inspection."],
      ["medium",2,"A user has reproduced the issue while a snapshot session was recording. What makes the captured execution available locally?","Finishing the session and downloading its snapshot provides the artifact for analysis."],
      ["medium",3,"A production incident is over and its recording is on disk. How can an engineer examine the captured call stack?","The downloaded snapshot supports offline inspection of captured execution."]
    ]);

  topic("deploy", "attach", "Configure attach debugging", "developer/devenv-attach-debug-next",
    ["Use an attach request","Select a WebServiceClient session","Select a Background session","Select a WebClient session"], [
      ["easy",0,"A developer wants to wait for an already-deployed process instead of publishing a project to launch it. Which debug request is appropriate?","An attach configuration connects the debugger to a target process or the next matching session."],
      ["medium",1,"On a server supporting these session types, which next-session target captures an incoming API request?","An incoming web service call runs under the WebServiceClient session type."],
      ["hard",2,"On premises, a scheduled job triggers the bug without any browser or HTTP client interaction. Which next-session type matches it?","Background processing runs in a Background session."],
      ["medium",3,"On premises, a tester will sign into the browser client and click Post. Which client type targets that next interactive session?","WebClient identifies a session from the Business Central web client."]
    ]);

  topic("deploy", "xliff", "Manage multilingual development", "developer/devenv-work-with-translation-files",
    ["Enable TranslationFile in app.json","Copy the generated .g.xlf to a language-specific .xlf","Set the translated file's target-language","Use a full build and publish"], [
      ["easy",0,"A new project does not generate a source translation file when built. Which manifest feature should be enabled?","TranslationFile enables generation of the XLIFF source file."],
      ["hard",1,"Translators have been editing the generated source file, then losing their changes on rebuild. Where should their work begin?","The generated file is rebuilt. A separately named target-language copy holds the translations."],
      ["medium",2,"A translator supplied French target text, but the translation document still identifies the wrong locale. Which XLIFF attribute should be corrected?","target-language identifies the locale supplied in the translated file."],
      ["hard",3,"A developer enabled translation generation, but translated captions are ignored during RAD publishing. Which build path should verify them?","RAD publishing and incremental builds ignore translations. Use a full build and publish to test them."]
    ]);

  topic("deploy", "launch", "Manage launch and manifest configuration", "developer/devenv-json-files",
    ["app.json","launch.json","The compiled .app package","The downloaded symbol packages"], [
      ["easy",0,"A publisher wants to change the display name recorded in the identity metadata for a new release. Where should it edit the project?","The manifest contains metadata including the app name and publisher."],
      ["easy",1,"A developer wants the debugger to target a different sandbox while retaining the same extension identity. Which file holds the launch configuration?","launch.json describes the environment and session used to run or debug the project."],
      ["medium",2,"A release administrator asks for the build output that can be installed as the extension. Which artifact should the developer provide?","The compiler packages the extension as a .app file."],
      ["medium",3,"The compiler must resolve the parameter types of a procedure in a dependency without that dependency's source project. What supplies them?","Downloaded symbols describe the dependency's accessible definitions."]
    ]);

  topic("deploy", "maintain", "Maintain extension compatibility", "developer/app-maintain",
    ["Test against the next major preview","Maintain a compatible Marketplace release","Upload a compatible per-tenant extension for the update","Review incompatibility notifications"], [
      ["medium",0,"A publisher wants to exercise business scenarios against the upcoming major version before its customers update. Where should it start?","A preview environment allows functional checks against the upcoming application version."],
      ["hard",1,"A Marketplace package blocks customers upgrading across many tenants. Which publisher action addresses the shared distribution channel?","The publisher supplies a compatible app version through Marketplace."],
      ["hard",2,"A tenant-specific customization needs changed code for its customer's next major environment version. Which delivery fits that channel?","A compatible per-tenant package can target the next major version during upload."],
      ["medium",3,"An admin needs to discover which installed extension the service has identified as incompatible before scheduling remediation. Which evidence should they inspect?","Compatibility notifications identify affected extensions so the publisher or partner can correct them."]
    ]);

  topic("deploy", "buildidentity", "Interpret package versions and identity", "developer/devenv-json-files",
    ["A minimum dependency version","An exact dependency version lock","A new application identity","A change to the debugger's target environment"], [
      ["hard",0,"A manifest requires library 2.0 and the server offers compatible versions 2.0 and 2.3 of the same library. What does 2.0 represent?","The dependency version is a lower bound. Symbol resolution can select a later compatible version."],
      ["medium",2,"A developer copies an app and gives the copy a fresh manifest GUID. What does the changed GUID identify?","The id field distinguishes applications. Giving the copy a new id changes its identity."]
    ]);

  topic("deploy", "technical", "Prepare the distribution package", "developer/devenv-checklist-submission",
    ["Check the object ID range","Check affix use","Review required manifest metadata","Remove interactive UI from the web-service execution path"], [
      ["medium",0,"A Marketplace app defines new objects outside its allocated number interval. What should be corrected?","New object IDs must follow the range assigned to the app."],
      ["medium",1,"Public identifiers for a Marketplace app omit the publisher's registered prefix or suffix. What validation concern does this raise?","Registered affixes distinguish extension identifiers and help prevent naming collisions."],
      ["easy",2,"The Marketplace review finds required information absent from app.json, though the AL sources compile. What should the publisher review?","Marketplace submissions have mandatory manifest properties beyond simply producing a build."],
      ["hard",3,"A signed Marketplace app exposes a codeunit as a web service. The code displays a modal dialog that causes calls to fail. What must the publisher change?","Objects exposed as web services must avoid UI that causes exceptions for service callers."]
    ]);

  topic("objects", "page-shapes", "Build pages", "developer/devenv-page-types-and-layouts",
    ["Card","List","Document","ListPart"], [
      ["easy",0,"Users edit many properties of one equipment record in fast tabs. Which page type fits that main page?","A Card presents a single entity in detail."],
      ["easy",1,"Users browse a collection of customer records in rows and open the one they need. Which standalone page type fits?","A List supports browsing a collection of records."],
      ["medium",2,"An order requires one header and editable lines on the same main page. Which page type matches the business document?","A Document page presents transaction header fields with a line subpage."],
      ["medium",3,"A supplier card needs an embedded grid of addresses. What page type should implement the embedded grid?","A ListPart presents rows as a part hosted on another page."]
    ]);

  topic("objects", "role", "Develop Role Center pages", "developer/devenv-designing-role-centers",
    ["A Role Center page","An activities part with cues","The navigation menu","A creation action"], [
      ["easy",0,"Which type of page provides the starting workspace for a Business Central role?","The Role Center provides a role-specific entry point to business activities."],
      ["medium",1,"Warehouse leads need a clickable count of shipments waiting to be picked on their home page. What should present it?","Activities parts use cues to show actionable counts and direct users to the relevant records."],
      ["medium",2,"The role needs a persistent route to posted shipments from its home page. Which element groups links to work areas?","The Role Center navigation menu organizes the lists and pages users visit."],
      ["medium",3,"A buyer needs a shortcut on the Role Center that starts a new purchase order. What kind of action fits?","Creation actions launch work on new records directly from the role's starting page."]
    ]);

  topic("objects", "page-ext", "Extend page layout", "developer/devenv-page-ext-object",
    ["addafter","addfirst","movebefore","modify"], [
      ["easy",0,"A new control must appear directly after the existing Address control. Which layout operation names Address as its anchor?","addafter inserts new content immediately after the specified anchor."],
      ["medium",1,"A new control must be the first child in an existing group. Which layout operation targets the group itself?","addfirst inserts the new child at the start of the named container."],
      ["hard",2,"An existing field should move ahead of another existing control without creating a second field. Which operation does this?","movebefore repositions an existing control relative to an anchor."],
      ["medium",3,"A base page already has a control in the right place, but its caption needs to change. Which operation targets its properties?","modify changes supported properties on an existing layout element."]
    ]);

  topic("objects", "table-key", "Build table keys", "developer/devenv-table-keys",
    ["The first declared key","A secondary key","A unique secondary key","A composite primary key"], [
      ["easy",0,"In a new AL table with several keys, what determines which declared key is primary?","AL treats the first key definition as the primary key."],
      ["medium",1,"Users frequently sort inspections by date. The date can repeat and the existing record identity is correct. Which addition fits?","A secondary key supplies an alternate access or sorting path."],
      ["hard",2,"Each row already has a primary ID. A second field in the same base table must also be unique. Which key definition enforces this?","A secondary key with Unique enabled enforces the alternate uniqueness constraint."],
      ["medium",3,"A line number is unique only within its order. Which primary key design can identify the line without a separate surrogate?","A composite key containing the order identifier and line number distinguishes rows across orders."]
    ]);

  topic("objects", "fields", "Define calculated fields", "developer/devenv-flowfields",
    ["Sum","Count","Exist","Lookup"], [
      ["easy",0,"A customer card needs the total amount from matching entries. Which FlowField calculation adds their amounts?","Sum aggregates the numeric source field over the matching records."],
      ["easy",1,"A purchase header needs the number of its lines, including zero-quantity lines. Which calculation counts records?","Count returns the number of records that satisfy the filters."],
      ["medium",2,"A release check needs a Boolean indicating whether any unresolved holds exist. Which FlowField method expresses that directly?","Exist yields true if at least one matching record exists."],
      ["medium",3,"An item record should display the description of its related category. Which FlowField method retrieves the field from the matching category?","Lookup reads a field from a related record."]
    ]);

  topic("objects", "field-values", "Interpret FlowField results", "developer/devenv-flowfields",
    ["5","2","3","0"], [
      ["medium",0,"A Sum FlowField selects signed quantities 8 and -3. What is its value after calculation?","Both matching values participate in the sum, giving 8 minus 3."],
      ["easy",1,"A Count FlowField selects rows with quantities 8 and -3. What value does it return?","Count reports two matching records regardless of their quantities."],
      ["hard",3,"A record is retrieved into AL and its numeric FlowField has never been calculated or set to auto-calculate. What is its initial value?","FlowFields are virtual fields initialized to zero until calculated in this context."],
      ["hard",2,"A Max FlowField selects the values -1, 0 and 3. What calculated amount does it return?","Max returns the largest value in the filtered set."]
    ]);

  topic("objects", "enum", "Build extensible enums", "developer/devenv-extensible-enums",
    ["Set Extensible on the base enum","Declare an enumextension","Assign a unique numeric value ID","Set the value's Caption"], [
      ["easy",0,"A publisher wants other extensions to be able to add delivery-status values. Which base enum property enables this?","Extensible allows an enum to accept values from enum extensions."],
      ["medium",1,"An extensible base enum already exists. Which object should a partner create to contribute a new member?","An enumextension augments the existing enum type."],
      ["hard",2,"Two enum members have different names but the extension would reuse an existing ordinal. What must change?","Each value in the combined enum must have a unique numeric ID."],
      ["medium",3,"The AL member has the desired code name, but users need a friendly translated label. What property supplies it?","Caption provides the displayed text for an enum value."]
    ]);

  topic("objects", "addin", "Develop control add-ins", "developer/devenv-control-addin-object",
    ["Scripts","StartupScript","StyleSheets","An AL event on the control add-in"], [
      ["easy",0,"A chart control needs a JavaScript library loaded into its browser component. Which property lists the script resources?","Scripts declares JavaScript files used by the control."],
      ["medium",1,"The control needs initialization code to run after the other scripts load. Which property identifies that entry script?","StartupScript specifies the script run when the control is initialized."],
      ["easy",2,"The browser component needs custom CSS. Which property identifies the CSS resources?","StyleSheets declares the control add-in's stylesheets."],
      ["hard",3,"When the user clicks a chart bar, JavaScript must notify the hosting AL page. Which part of the add-in's AL contract exposes that callback?","An event on the control add-in can be invoked from JavaScript and handled by the page."]
    ]);

  topic("objects", "dataset", "Design the report dataset", "developer/devenv-report-dataset",
    ["A dataitem","A column","DataItemLink","A query feeding the report through AL"], [
      ["easy",0,"Which report dataset element iterates a source table such as Sales Header?","A dataitem establishes the table and iteration for a dataset section."],
      ["easy",1,"The report already visits each item. What element exposes Item.Description to the layout?","A dataset column publishes a field or expression for the layout."],
      ["medium",2,"A nested line dataitem is returning lines from unrelated documents. Which property links child fields to the current parent?","DataItemLink applies the parent-to-child field relationship."],
      ["hard",3,"An existing AL query already joins and groups several tables. How can the report use those results without recreating the joins as report dataitems?","Report AL can open and read the query and map its result values into dataset columns."]
    ]);

  topic("objects", "triggers", "Choose report triggers", "developer/devenv-report-triggers",
    ["OnPreReport","OnPreDataItem","OnAfterGetRecord","OnPostDataItem"], [
      ["medium",0,"The user has closed the request page. Which report trigger runs before the report's dataitems are processed?","OnPreReport runs after the request page and before data processing."],
      ["medium",1,"A report must add a runtime filter immediately before it starts reading a particular dataitem. Which trigger fits?","OnPreDataItem runs before the first record in that dataitem."],
      ["easy",2,"An invoice report should calculate a display value for each retrieved header record. Which trigger should perform this work?","OnAfterGetRecord runs for each retrieved record of the dataitem."],
      ["hard",3,"A report must finalize a per-dataitem result once after the last row in that dataitem, while other dataitems may still follow. Which trigger fits?","OnPostDataItem runs after that dataitem has finished processing."]
    ]);

  topic("objects", "request", "Develop the report request page", "developer/devenv-request-pages-for-reports",
    ["RequestFilterFields","A control bound to a request option variable","SaveValues","UseRequestPage"], [
      ["easy",0,"Which dataitem property proposes Posting Date as a standard filter on a report request page?","RequestFilterFields specifies the fields offered for filtering that dataitem."],
      ["medium",1,"A report needs a Show Details switch that changes presentation and is independent of any table field filter. What should the developer add?","An options control can bind a report variable that the report uses while processing."],
      ["medium",2,"Repeat users want their last-used settings recalled when they run the report again. Which request-page property enables saved settings?","SaveValues allows request-page settings to be retained in supported runs."],
      ["hard",3,"An unattended report should bypass the request page entirely. Which report-level property controls whether the page appears?","UseRequestPage controls whether the report displays a request page."]
    ]);

  topic("objects", "report-extra", "Extend a report", "developer/devenv-report-ext-object",
    ["Add columns to an existing dataitem","Add a new dataitem","Supply a new layout and select it","Add controls to the request page"], [
      ["easy",0,"A base report already reads Vendor, but a custom vendor field is absent from its dataset. What should the extension add?","A report extension can add columns to a dataitem supplied by the base report."],
      ["medium",1,"A report's existing dataset has no entry for the separate inspection table that must be iterated. What should the extension add?","A report extension can add another dataitem and link it to existing data."],
      ["hard",2,"An extension adds a column and a replacement printable design, but users still see the old layout after installation. What must be supplied and selected?","Extensions can supply new layouts. Their installation does not automatically make a new layout the selected one."],
      ["medium",3,"A user needs an extra parameter on an extensible report before running it. Where can the extension expose that input?","Report extensions can add request-page controls for new options."]
    ]);

  topic("objects", "report-language", "Implement multilingual reports", "developer/devenv-report-localization",
    ["Report.Language","Report.FormatRegion","A translated label","The recipient's language and format-region settings"], [
      ["easy",0,"Which report property selects the language of captions and other language-dependent output at runtime?","Language determines the language used by the report instance."],
      ["medium",1,"An invoice has English captions, but its numbers and dates must use a different regional convention. Which report property addresses formatting?","FormatRegion controls localized data formatting independently of caption language."],
      ["medium",2,"An invoice layout has a hardcoded heading. Which dataset-accessible resource should supply localizable heading text?","A report label can have translations and provide the caption to the layout.","developer/devenv-using-labels"],
      ["hard",3,"A batch prints invoices for recipients with different language and regional conventions. Which values should drive both report settings per recipient?","The document audience can differ from the operator. Recipient-specific language and format region determine the required output."]
    ]);

  topic("objects", "report-route", "Substitute a report", "developer/devenv-substituting-reports",
    ["Subscribe to OnAfterSubstituteReport","Compare the requested ReportId","Set the replacement NewReportId","Use a report layout selection"], [
      ["medium",0,"Existing actions invoke a standard report ID. What extension point can redirect those invocations to another report?","The report management substitution event lets a subscriber supply a replacement report."],
      ["hard",1,"A substitution subscriber accidentally reroutes unrelated reports. Which check is missing before assigning the replacement?","The subscriber must limit its assignment to requests for the intended original report."],
      ["medium",2,"The subscriber recognizes the correct original report. How does it tell the caller which report to run?","It assigns the replacement identifier to the event's variable NewReportId parameter."],
      ["easy",3,"A customer wants to change the printed design while keeping the same report and dataset. Which choice addresses that requirement?","Selecting a different layout changes rendering without substituting another report object."]
    ]);

  topic("objects", "codeunit", "Create and access codeunits", "developer/devenv-codeunit-object",
    ["A codeunit procedure","The OnRun trigger","A variable of the codeunit type","A local procedure"], [
      ["easy",0,"Several pages need the same callable invoice calculation. What should expose the reusable operation?","A codeunit procedure can hold shared business logic and be called from different objects."],
      ["medium",1,"Which trigger is invoked when a caller runs a codeunit as an object?","OnRun is the entry trigger for running a codeunit."],
      ["medium",2,"A page needs to call two named public procedures in a particular codeunit. What can it declare to access them?","A variable of that codeunit type exposes its accessible procedures."],
      ["medium",3,"A calculation helper must be callable only from within the codeunit that owns it. How should the procedure be declared?","A local procedure limits its visibility to the defining object."]
    ]);

  topic("objects", "events", "Create events and subscribers", "developer/devenv-events-in-al",
    ["A business event","An integration event","A trigger event","An event subscriber"], [
      ["easy",3,"Which AL element contains the extension's reaction when another object raises an event?","A subscriber is invoked when the corresponding published event is raised."],
      ["hard",0,"A publisher wants to promise a stable notification that an invoice was posted, independent of the posting implementation. Which event category fits?","Business events describe business changes and carry a stronger expectation of a stable contract."],
      ["medium",1,"The publisher exposes a hook at an implementation point so extensions can add behavior to that process. Which explicit event category fits?","Integration events expose technical extension points in application code."],
      ["medium",2,"A developer needs an existing platform notification around a table insert without adding a new publisher. Which category provides it?","Trigger events are raised automatically in connection with specified platform operations."]
    ]);

  topic("objects", "interfaces", "Implement interfaces", "developer/devenv-interfaces-in-al",
    ["Declare an interface","Implement its procedures in a codeunit","Use an interface-typed variable","Publish a separate extended interface"], [
      ["easy",0,"Several tax providers must expose the same Calculate operation. Which object declares this callable contract?","An interface defines the procedures each implementation must supply."],
      ["medium",1,"An AL codeunit claims it implements a tax interface but omits one required method. How should it satisfy the contract?","A codeunit implementing the interface must implement all required procedures."],
      ["medium",2,"A caller should run the currently selected tax provider without using its concrete codeunit name at the call site. What should it use?","An interface variable can hold an implementation and dispatch interface calls to it."],
      ["hard",3,"Third parties already implement a published interface. A second release needs an optional additional method while keeping old implementations valid. Which design fits?","A new interface extending the original can express the new capability without changing the old contract."]
    ]);

  topic("objects", "install", "Create installation codeunits", "developer/devenv-extension-install-code",
    ["OnInstallAppPerCompany","OnInstallAppPerDatabase","Inspect the app's DataVersion","Combine or explicitly coordinate dependent steps"], [
      ["easy",0,"Which install trigger should initialize a setup row separately for each company?","OnInstallAppPerCompany executes in the context of each company."],
      ["medium",1,"An extension needs one database-wide initialization operation regardless of company count. Which install trigger is appropriate?","OnInstallAppPerDatabase runs once for the database."],
      ["hard",2,"An extension must distinguish a first install from reinstalling the same version with retained data. What can its install code inspect?","DataVersion identifies the version of the existing data. An empty version indicates a fresh installation."],
      ["hard",3,"Two install codeunits assume one always seeds data before the other reads it. How should the publisher address that assumption?","The platform makes no guarantee about the order of separate install codeunits. Order-sensitive work needs explicit coordination."]
    ]);

  topic("objects", "upgrade", "Create upgrade codeunits", "developer/devenv-upgrading-extensions",
    ["OnCheckPreconditionsPerCompany","OnUpgradePerCompany","OnValidateUpgradePerCompany","An upgrade tag"], [
      ["medium",0,"Before migrating a company's data, the app must reject an unsupported legacy setup. Which upgrade phase fits?","The preconditions trigger checks requirements before performing the upgrade."],
      ["easy",1,"A new version needs to transform every company's stored data. Which company-scoped trigger owns that transformation?","OnUpgradePerCompany executes the actual migration for each company."],
      ["hard",2,"The transformation has finished. Which upgrade trigger should check that each company's totals still reconcile?","The validation phase checks the outcome of performed upgrade work."],
      ["hard",3,"Migration code remains in later releases but should skip companies that already completed that migration. Which persistent marker supports this?","An upgrade tag can record completion so later upgrades skip that step."]
    ]);

  topic("objects", "tasks", "Manage scheduled tasks", "developer/devenv-task-scheduler",
    ["TaskScheduler.CreateTask","TaskScheduler.SetTaskReady","A failure codeunit","A job queue entry"], [
      ["easy",0,"Which method registers a task for a codeunit to run in the background at or after a specified time?","CreateTask adds a scheduled task."],
      ["hard",1,"A task was deliberately created unready while its inputs were prepared. Which call makes the existing task eligible to execute?","SetTaskReady changes the task to ready without duplicating it."],
      ["medium",2,"A scheduled task needs dedicated error-handling logic if execution ultimately fails. What can be specified alongside the main codeunit?","The task can identify a separate failure codeunit."],
      ["medium",3,"Users must be able to change the recurrence and schedule from the Business Central client. Which scheduling mechanism fits?","The job queue exposes scheduling for administrators and business users."]
    ]);

  topic("objects", "permissions", "Create and extend permission sets", "developer/devenv-permissionset-object",
    ["An assignable permission set","A nonassignable component permission set","An entitlement","The AL permission-set generation command"], [
      ["easy",0,"An administrator needs to select an extension role directly on a user's permission assignments. What should the extension publish?","An assignable permission set can be assigned directly to users."],
      ["medium",1,"A publisher wants a reusable block of object permissions composed into several roles and hidden from direct assignment. Which artifact fits?","A nonassignable permission set serves as a reusable building block."],
      ["medium",2,"Which object groups permissions associated with product licensing or service plans?","Entitlements define the licensing-related collection of permission sets."],
      ["hard",3,"An extension has added many new objects and needs a starting inventory of permissions for its own project. Which tool can generate or update this file?","The AL extension includes a command to generate a permission set for the active project's objects."]
    ]);

  topic("objects", "inherent", "Apply inherent permissions", "developer/devenv-inherent-permissions",
    ["Use inherent permissions on a narrowly scoped method","Keep the privileged target in the same extension","Use InherentPermissionsScope::Both","Rely on the permission ending when the method completes"], [
      ["medium",0,"A system routine must read an internal app table without granting every caller ongoing direct access. Which design fits?","Inherent permissions can elevate a specific method while its code runs."],
      ["hard",1,"An inherent permission targets a table shipped in an unrelated vendor's extension. Which constraint prevents that design?","Inherent permissions are restricted to objects in the same extension."],
      ["hard",2,"A dedicated procedure needs its declared inherent rights to apply to both the permissions and entitlements scopes. Which scope setting expresses this explicitly?","Both covers permissions and entitlements. It is also the default when the developer omits the scope argument."],
      ["hard",3,"After an authorized action finishes, its caller must no longer have the temporary privilege the action needed. Which inherent-permission behavior satisfies this?","The elevated permission belongs to the executing code and is revoked after execution completes."]
    ]);

  topic("objects", "permission-ext", "Manage permission set extensions", "developer/devenv-permissionset-ext-object",
    ["Extend an existing permission set","Create a different restricted role","Constrain added rights to the extension's own objects","Inspect the role with all installed extensions applied"], [
      ["medium",0,"Existing users of a role need access to a new table supplied by an installed extension. How can the publisher add the rights to that role?","A permission set extension can add permissions to an existing AL permission set."],
      ["hard",1,"A partner wants its extension to remove base delete rights from a standard role. Which design can express the desired smaller grant?","A permission set extension is additive. A separate restricted role can omit that right when the broader role is not assigned."],
      ["medium",2,"A publisher extends a common standard role. Which practice reduces surprises for tenant administrators?","The documented practice is to add rights for objects belonging to the extension itself."],
      ["hard",3,"A role grants more access than its base AL definition seems to allow. What should an administrator examine before deciding the base definition is wrong?","Installed permission set extensions can add rights to the effective role."]
    ]);

  topic("objects", "join-choice", "Link and join query dataitems", "developer/devenv-query-links-joins",
    ["InnerJoin","LeftOuterJoin","RightOuterJoin","FullOuterJoin"], [
      ["easy",0,"A query should return only customers that have orders and orders that match a customer. Which join fits?","An inner join retains only matching pairs."],
      ["medium",1,"Customer is the upper dataitem and Order is the lower one. The result must keep all customers, including those without an order, but exclude orphan orders. Which join fits?","A left outer join preserves unmatched records from the upper dataitem."],
      ["hard",2,"Customer is above Order in a reconciliation query. Keep all orders, even with missing customers, but omit customers without orders. Which join fits?","A right outer join preserves unmatched lower records and excludes unmatched upper records."],
      ["hard",3,"A reconciliation needs matched records plus unmatched records on either side. Which join keeps both sets of exceptions?","A full outer join retains both unmatched upper and unmatched lower records."]
    ]);

  topic("objects", "query-filter", "Apply filters to queries", "developer/devenv-query-filters",
    ["DataItemTableFilter","ColumnFilter","A filter row","SetRange on the query variable"], [
      ["medium",0,"A query must always exclude draft entries, even when callers set their own filters. Where should this fixed condition be declared?","A DataItemTableFilter is static and combines with other filters."],
      ["medium",1,"A result column needs a default filter that calling AL can replace on that same column. Which property supplies it?","ColumnFilter supplies a default filter that a runtime filter on the same column can override."],
      ["hard",2,"Calling AL must filter on a status field without adding that field to the output columns. Which query element makes this possible?","A filter row exposes a named filtering field without including it in the result columns."],
      ["easy",3,"A caller has a query variable and wants to limit a named filter to one customer's number before opening it. Which action fits?","SetRange applies an exact value or range to the specified query field."]
    ]);

  topic("objects", "aggregate", "Aggregate query data", "developer/devenv-query-totals-grouping",
    ["Sum","Average","Min","Count"], [
      ["easy",0,"A query groups ledger entries by account. Which Method totals their signed amounts?","Sum adds all selected numeric values within each group."],
      ["medium",1,"For each vendor, a query should return the mean lead time of its matching receipts. Which Method supplies that figure?","Average computes the arithmetic mean within each group."],
      ["medium",2,"A query needs the smallest numeric quantity from each item's entries. Which Method returns it?","Min returns the smallest value in the group."],
      ["medium",3,"A query must show how many matching entries belong to each grouping key. Which aggregate measures records?","Count returns the number of records in the group."]
    ]);

  topic("objects", "query-life", "Consume query results", "developer/methods-auto/query/query-data-type",
    ["Open","Read","Close","SetFilter"], [
      ["easy",0,"The query's runtime filters are configured. Which method executes the query and makes its dataset available?","Open starts the query and creates the results for iteration."],
      ["medium",1,"A query is open but its first result has not been retrieved. Which method advances to that first row?","Read advances through the dataset one record at a time."],
      ["easy",2,"A consumer has finished iterating its query and wants to release the open dataset. Which method fits?","Close ends the open query dataset."],
      ["medium",3,"Before executing a query, a caller needs a comparison expression with placeholders on a named query column. Which method accepts that expression?","SetFilter applies an AL filter expression to the specified column or filter row."]
    ]);

  topic("objects", "report-run", "Process reports and datasets", "developer/devenv-report-object",
    ["Set ProcessingOnly to true","Define the report dataset","Provide a rendering layout","Declare a report request page"], [
      ["easy",0,"A batch report updates records and should produce no printable document. Which property directly signals that purpose?","ProcessingOnly marks a report that processes data without generating printable output."],
      ["medium",1,"A new report needs to choose the tables to iterate and values to output. Which part declares this?","The dataset declares dataitems and columns for the report."],
      ["medium",2,"The dataset already contains the correct values. What gives the printable document its visual structure?","The layout defines how dataset values appear in the document."],
      ["easy",3,"A batch calculation should offer a user-entered cutoff date before execution. Where can the report expose its options?","The request page collects report options and filters before processing."]
    ]);

  topic("objects", "join-results", "Predict query join results", "developer/devenv-query-links-joins",
    ["2 rows","3 rows","4 rows","6 rows"], [
      ["hard",0,"Upper customers are A and B. Two lower orders match A and one lower order belongs to absent customer C. How many rows does an inner join return?","Only A's two matching orders form pairs. B and the orphan order are excluded."],
      ["hard",1,"Upper items are A and B. A has two matching prices and B has none. How many rows does a left outer join return?","A produces two pairs. The left join also preserves one row for B."],
      ["hard",2,"Upper records have keys A and B. Lower records have keys A, A and C. How many rows does a full outer join produce?","There are two A pairs, an unmatched B and an unmatched C."],
      ["medium",3,"A cross join combines two locations with three shifts. How many rows does it produce?","A cross join pairs each of the two locations with each of the three shifts."]
    ]);

  topic("objects", "group-results", "Predict query aggregation", "developer/devenv-query-totals-grouping",
    ["One result row","Two result rows","Three result rows","Four result rows"], [
      ["medium",0,"A query only returns Sum(Quantity) over four selected entries and has no grouping columns. How many result rows contain the total?","Without a nonaggregate grouping column, all four entries form one group."],
      ["medium",1,"A query returns customer and Sum(Amount). Entries belong to C1, C1 and C2. How many result rows does it return?","The two distinct customer values form two groups."],
      ["hard",2,"A query returns customer, currency and Sum(Amount). Its customer/currency pairs are A/EUR, A/USD, A/USD and B/USD. How many rows result?","Grouping uses both nonaggregate columns, giving three distinct pairs."],
      ["hard",3,"A query that grouped four entries into two customers gains a nonaggregate unique Entry No. column. How many groups now remain?","Adding a distinct entry identifier separates every entry into its own group."]
    ]);

  topic("objects", "query-report", "Use a query to create a report", "developer/devenv-report-dataset",
    ["Use an Integer dataitem","Open the query in OnPreDataItem","Read the next query row in OnAfterGetRecord","Break when Query.Read returns false"], [
      ["medium",0,"A report must iterate an AL query result instead of iterating its underlying physical tables. What dataitem drives Microsoft's documented pattern?","An Integer dataitem drives the report while query rows supply its column values."],
      ["medium",1,"In an Integer-driven query report, where should the dataset be opened once before row processing?","OnPreDataItem initializes the query before iteration begins."],
      ["hard",2,"An Integer-driven report repeatedly displays one query result. What should the report do for each Integer record?","Reading in OnAfterGetRecord advances the query in step with the report."],
      ["hard",3,"A query-backed report keeps iterating Integer rows after the last query row. Which exit condition should stop the dataitem?","A false return from Read means the query is exhausted, so the report stops the driving dataitem."]
    ]);

  topic("objects", "layout", "Select document report layouts", "https://learn.microsoft.com/en-us/dynamics365/business-central/ui-manage-report-layouts",
    ["A Word layout","An Excel layout","An RDL layout","An export of the raw dataset"], [
      ["easy",0,"Office staff must adjust the letterhead of an invoice in Microsoft Word. Which layout should they be given?","A Word layout is editable in Word and can bind content controls to report data."],
      ["medium",1,"Finance wants a report delivered as a workbook with worksheets, formulas and pivot tables. Which layout best fits?","Excel layouts support workbook-based presentation and analysis."],
      ["medium",2,"A report designer intends to use Report Builder for a precisely paginated printable report. Which layout format fits that tool?","Report Builder designs RDL report layouts."],
      ["hard",3,"A printed total looks wrong. Before changing the layout, the developer needs to inspect which values the report actually supplied. What should they inspect?","A raw dataset export separates dataset values from calculations or formatting applied by the layout.","https://learn.microsoft.com/en-us/dynamics365/business-central/report-analyze-excel"]
    ]);

  topic("objects", "extension-table", "Build table extensions", "developer/devenv-table-ext-object",
    ["Add a key in the table extension","Declare a new field in the table extension","Change the original primary key from the extension","Replace the target table with a temporary table"], [
      ["medium",0,"A developer needs another indexed access path on supported fields of an extensible table without changing record identity. What can they do?","A table extension can add a secondary key subject to the field restrictions for extension keys."],
      ["easy",1,"A partner's data is a new stored attribute on an existing extensible table. Which addition is required in the table extension?","A new field in the table extension supplies storage for the additional attribute."]
    ]);

  topic("logic", "profiles", "Create profiles and customize pages", "developer/devenv-profile-object",
    ["A profile object","The profile's RoleCenter property","The profile's Customizations property","A page customization object"], [
      ["easy",0,"A partner wants to package a named role for purchasing agents. Which AL object describes the role?","A profile packages a role and its associated user experience."],
      ["medium",1,"A role starts at the wrong home page. Which property assigns its intended Role Center?","RoleCenter references the starting page for the profile."],
      ["medium",2,"Several page customizations exist but a particular profile should use only two. Which property lists the selected customizations?","Customizations associates specific page customization objects with the profile."],
      ["hard",3,"A field should be hidden in a published layout for one role while remaining available in other profiles. What object describes that page-specific difference?","A page customization object can be attached to the chosen profile."]
    ]);

  topic("logic", "views", "Create list views", "developer/devenv-views",
    ["A named list view","The Filters property of a view","The OrderBy property of a view","A layout change within the view"], [
      ["easy",0,"Users need a shortcut to a recurring presentation of late orders on a list. What can the extension define?","A named view supplies a reusable way to display a list."],
      ["medium",1,"The Overdue view still includes open orders whose due dates have not arrived. Which part of its definition constrains the records?","Filters controls the view's record selection."],
      ["medium",2,"A view has the right orders, but they should appear by due date. Which property sets its sort order?","OrderBy specifies the ordering applied by the view."],
      ["hard",3,"One view needs a column shown for inspection work that other views need not show. Where can the developer describe that difference?","Views can carry layout changes in addition to filtering and sorting."]
    ]);

  topic("logic", "tips", "Implement user assistance", "administration/onboarding-teaching-tips-tours",
    ["AboutTitle","AboutText","A control-level teaching tip","A page-level teaching tip"], [
      ["easy",0,"Which property supplies the heading of a teaching tip?","AboutTitle is the short title paired with the teaching tip's body text."],
      ["easy",1,"Where should the developer put a teaching tip's explanation below its heading?","AboutText supplies the descriptive text."],
      ["medium",2,"A tour should explain the specific Approve action while drawing attention to that control. What should carry the teaching tip?","A control-level tip targets the action or field users are learning."],
      ["medium",3,"A user opening a new workspace needs an introductory explanation of the purpose of the whole page. What should provide it?","A page-level teaching tip introduces that page and can start its tour."]
    ]);

  topic("logic", "wizard", "Integrate assisted setup", "developer/devenv-designing-navigate-pages",
    ["A NavigatePage","A step-specific group","A Next or Back action","A Finish action"], [
      ["easy",0,"Which page type underlies a guided, multi-step assisted setup experience?","NavigatePage supports the staged flow of an assisted setup guide."],
      ["medium",1,"Only fields for the current setup step should be visible. Which layout element can group them behind the step's visibility condition?","Step-specific groups can be shown or hidden as the user moves through the wizard."],
      ["medium",2,"Users should move between wizard steps without completing setup. Which action should change the active step?","Navigation actions update the wizard's current step."],
      ["hard",3,"A wizard collects provisional choices over several steps. Which action is the clearest point to complete the setup after the user reviews them?","Finish completes the guided sequence and can perform the final setup work."]
    ]);

  topic("logic", "table-types", "Differentiate functional table types", "https://learn.microsoft.com/en-us/training/modules/identify-table-types/",
    ["Master table","Supplemental table","Journal line table","Ledger entry table"], [
      ["easy",0,"Which functional table type holds reusable business entities such as customers that participate in many transactions?","Master records identify entities repeatedly referenced by transactions."],
      ["medium",1,"A company maintains short payment-term codes and descriptions shared by customer records. Which table category fits these supporting values?","Supplemental tables supply classifications and supporting data for other records."],
      ["medium",2,"An accountant edits a batch of entries before posting. Which table category holds the editable transaction lines?","Journal line tables contain unposted transaction input."],
      ["hard",3,"A developer needs the posted financial movements backing a balance. Which category contains those historical transactions?","Ledger entry tables hold posted movements used for balances and analysis."]
    ]);

  topic("logic", "document", "Apply the document data pattern", "https://learn.microsoft.com/en-us/training/modules/use-document-standards-business-central/",
    ["An unposted document header","An unposted document line","A posted document header","A ledger entry"], [
      ["easy",0,"Where should an editable sales order store the one sell-to customer shared by all its lines?","The unposted header carries information common to the whole order."],
      ["medium",1,"One order contains several items with different quantities. Which table should hold each item and quantity before posting?","A document line holds information specific to one line."],
      ["hard",2,"After posting an invoice, a developer needs the posted recipient and invoice number for printing. Which type supplies those document-level fields?","A posted document header keeps document-level information for the posted invoice."],
      ["hard",3,"To calculate an account balance after a document posts, which of these record types represents the accounting movement?","Posting creates ledger entries for the accounting effect of the business document.","https://learn.microsoft.com/en-us/training/modules/identify-table-types/"]
    ]);

  topic("logic", "procedures", "Create custom procedures", "developer/devenv-al-methods",
    ["Pass a scalar parameter by value","Declare a scalar parameter with var","Declare a procedure return type","Declare a local variable inside the procedure"], [
      ["easy",0,"An AL helper needs a copy of an Integer and must leave the caller's Integer unchanged when assigning to its parameter. Which declaration fits?","A value parameter receives a copy of the scalar value."],
      ["medium",1,"A parsing helper must fill the caller's Decimal variable as an output parameter. Which declaration gives it access to that variable?","A var parameter allows changes to reach the caller's variable."],
      ["medium",2,"A function should supply a Boolean to an if expression. What should its signature declare?","A Boolean return type gives the call a value usable in a condition."],
      ["hard",3,"A temporary working total should begin fresh on each call and be inaccessible to the codeunit's other procedures. Where should it live?","A procedure-local variable has the required scope and invocation lifetime."]
    ]);

  topic("logic", "access", "Limit access using modifiers", "developer/devenv-using-access-modifiers",
    ["local","internal","protected","public"], [
      ["easy",0,"A procedure should be callable only inside its defining object. Which modifier fits?","local restricts access to code in the same object."],
      ["medium",1,"A helper must be available to other objects in the same app but hidden from ordinary dependent extensions. Which access level fits?","internal limits the symbol to the module, apart from explicitly granted internals access."],
      ["hard",2,"A base object's procedure should also be available to objects extending it, while unrelated external callers should not see it. Which access level fits?","protected permits access from the defining object and extensions of it."],
      ["medium",3,"A library deliberately exposes a callable procedure to ordinary dependent apps. Which access level fits?","public exposes the procedure to external callers that can access the object."]
    ]);

  topic("logic", "records", "Retrieve and navigate records", "developer/devenv-get-find-and-next-methods",
    ["Get","FindFirst","FindSet","Next"], [
      ["easy",0,"The complete primary key is known. Which record method directly retrieves the corresponding row?","Get looks up a record by primary key."],
      ["medium",1,"A page action needs only the first record in the current filtered order. Which method most directly expresses that intent?","FindFirst retrieves the first record using the active filter and key."],
      ["medium",2,"A calculation intends to process every record in a filtered set. Which method should start its iteration?","FindSet is designed to retrieve a set for traversal."],
      ["hard",3,"A repeat loop has processed the current record. Which method moves forward and returns zero when no next record is found?","Next advances through the active set and reports the number of steps taken."]
    ]);

  topic("logic", "filters", "Filter record variables", "developer/devenv-setcurrentkey-setrange-setfilter-getrangemin-and-getrangemax-methods",
    ["SetRange","SetFilter","GetRangeMin","GetRangeMax"], [
      ["easy",0,"A caller has a lower and upper posting date and wants the inclusive interval between them. Which method accepts those two bounds?","SetRange can apply a simple inclusive range to one field."],
      ["medium",1,"A caller needs a comparison expression such as greater than a supplied amount. Which method accepts the expression and placeholder arguments?","SetFilter supports filter strings with operators and replacement values."],
      ["medium",2,"A posting-date field has a single range and the procedure needs its starting date. Which method retrieves it?","GetRangeMin retrieves the lower endpoint of a range filter."],
      ["hard",3,"A procedure validated that a quantity filter is a simple interval and needs the largest permitted quantity from that interval. Which method returns it?","GetRangeMax reads the range's upper endpoint without scanning matching rows."]
    ]);

  topic("logic", "streams", "Manage files and streams", "developer/devenv-streams-overview",
    ["An InStream","An OutStream","CopyStream","A temporary blob with input and output streams"], [
      ["easy",0,"A parser reads bytes from an uploaded file. Which stream direction does it consume?","An InStream is a source from which AL reads data."],
      ["easy",1,"A procedure writes a new export payload. Which stream direction does it need as a destination?","An OutStream receives data written by AL."],
      ["medium",2,"Existing input and output streams are available. Which operation transfers their content without manually iterating byte by byte?","CopyStream transfers content from an input stream to an output stream."],
      ["hard",3,"An online extension must first build a file in memory and later read its contents for upload. What can back both phases?","A temporary blob can first expose an output stream for writing and then an input stream for reading."]
    ]);

  topic("logic", "try", "Manage errors with try methods", "developer/devenv-handling-errors-using-try-methods",
    ["Inspect the try method's Boolean result","Let the error propagate normally","Retrieve the last error text","Keep database writes outside the try method"], [
      ["medium",0,"A caller should continue with a fallback when an AL TryFunction fails. How should it call the method?","Using the Boolean result activates try behavior and lets the caller branch on failure."],
      ["hard",1,"A caller invokes a TryFunction as a plain statement, ignoring its return value. What happens to an error raised inside?","Without using the return value, the call behaves like an ordinary call and the error propagates."],
      ["medium",2,"A try call returned false, and the caller must explain which operation failed. What can it do immediately afterwards?","The last-error information contains the underlying error text."],
      ["hard",3,"An online routine currently writes records inside a try method, expecting an automatically rolled-back transaction on failure. Which design avoids relying on that expectation?","Caught try-method errors do not automatically roll back writes made inside the try method."]
    ]);

  topic("logic", "control", "Implement AL statements", "developer/devenv-al-control-statements",
    ["case","while","repeat..until","for"], [
      ["easy",0,"An enum value selects one of several mutually exclusive branches. Which construct lists the possible values directly?","case dispatches based on the expression's matching value."],
      ["medium",1,"A polling loop must check its condition before running and may execute zero times. Which construct tests first?","while evaluates its continuation condition before the loop body."],
      ["medium",2,"A loop must always attempt its operation once and then stop when a condition becomes true. Which construct fits?","repeat..until evaluates the stopping condition after the loop body."],
      ["easy",3,"A loop must visit each integer index from 1 through a known final index. Which construct expresses that directly?","for manages an integer control variable over the supplied bounds."]
    ]);

  topic("logic", "lists", "Declare and use AL lists", "developer/methods-auto/list/list-data-type",
    ["Get","Add","Contains","Count"], [
      ["easy",0,"Which AL List method retrieves the element at a supplied one-based position?","Get accesses a list entry by its index."],
      ["medium",1,"Which operation appends a new item after the last element of an AL List?","Add places the supplied value at the end."],
      ["medium",2,"A list may contain a particular location code. Which method answers the membership question directly?","Contains returns whether the value appears in the list."],
      ["medium",3,"A loop needs the current number of entries in an AL List. Which method supplies its inclusive last index when the list is nonempty?","List indices start at one, so Count is also the last valid index of a nonempty list."]
    ]);

  topic("logic", "dictionary", "Manage keyed data", "developer/methods-auto/dictionary/dictionary-data-type",
    ["ContainsKey","Get","Set","Remove"], [
      ["easy",0,"Which Dictionary method checks whether a customer number is present as a key?","ContainsKey tests key membership."],
      ["medium",1,"The key is known to exist. Which Dictionary method reads the amount associated with it?","Get returns the value for the specified key."],
      ["medium",2,"An existing key needs a replacement value without changing the key itself. Which method fits?","Set assigns a value to the specified key."],
      ["medium",3,"An item should no longer appear in a temporary Dictionary lookup. Which method deletes its key-value entry?","Remove eliminates the entry identified by its key."]
    ]);

  topic("logic", "loops", "Trace AL control flow", "developer/devenv-al-control-statements",
    ["0","1","3","6"], [
      ["medium",1,"n starts at 0. A repeat loop increments n by one, then tests the stop condition n >= 0. What is n afterwards?","The body runs before the stop test, so the first increment produces 1 and ends the loop."],
      ["medium",0,"n starts at 0. A while loop increments n only while n < 0. What is n afterwards?","The initial condition is false, so the body never executes."],
      ["hard",3,"total starts at 0. For i from 1 to 3, the body adds i to total. What is the final total?","The three iterations add 1, 2 and 3 for a total of 6."],
      ["hard",2,"n starts at 6. A repeat loop subtracts 3 from n until n <= 4. What is n when the loop ends?","The first body execution produces 3, which satisfies the stop condition."]
    ]);

  topic("logic", "error-ui", "Implement actionable errors", "developer/devenv-actionable-errors",
    ["A fix-it action","A show-it action","The error title","The error message"], [
      ["medium",0,"An error can be safely resolved by a known correction. Which kind of error action should offer that correction directly?","A fix-it action invokes code that corrects the condition."],
      ["medium",1,"The user must edit the invalid record and decide how to correct it. Which action should open that record?","A show-it action navigates the user to the relevant data for correction."],
      ["easy",2,"An actionable error needs a short heading naming the problem. Which element provides it?","The title identifies the error briefly above its explanation."],
      ["medium",3,"The user needs a sentence explaining why a document cannot be released. Which element supplies that explanatory text?","The error message gives the user context about the failure."]
    ]);

  topic("logic", "write-record", "Apply validation and write changes", "developer/methods-auto/record/record-validate-method",
    ["Call Validate on the field","Assign the field with :=","Call Get on the record","Call FindSet on the table"], [
      ["easy",0,"Changing a quantity in AL must execute its table field's OnValidate logic. Which operation performs that validation?","Validate assigns the value and invokes the table field's validation logic."],
      ["hard",1,"A developer is tracing why an AL quantity change bypassed the field's OnValidate trigger. Which statement form could have changed the in-memory value that way?","Direct assignment places the value in the record buffer without calling the field validation trigger."]
    ]);

  topic("test", "test-methods", "Develop test codeunits and procedures", "developer/devenv-test-codeunits-and-test-methods",
    ["Subtype = Test","The Test attribute","A normal helper procedure","A handler method"], [
      ["easy",0,"Which codeunit setting identifies it as a container for AL test methods?","A test codeunit uses the Test subtype."],
      ["easy",1,"A procedure inside a test codeunit must be discovered and run as an individual test. What marks it?","The Test attribute identifies a procedure as a test method."],
      ["medium",2,"Several tests share setup code. The setup must run only when an individual test calls it. Which procedure kind fits?","An ordinary helper runs when invoked and is not discovered as a standalone test."],
      ["medium",3,"A test needs to supply the response that a user would normally enter in a dialog. What type of procedure simulates that interaction?","Handlers replace designated user interactions during test execution."]
    ]);

  topic("test", "handlers", "Handle interactive test prompts", "developer/devenv-creating-handler-methods",
    ["MessageHandler","ConfirmHandler","StrMenuHandler","ModalPageHandler"], [
      ["easy",0,"An informational Message statement interrupts an unattended test. Which handler should verify its text?","MessageHandler receives the message text without requiring a user."],
      ["medium",1,"Tested code asks a yes-or-no question. Which handler can set the Boolean reply?","ConfirmHandler receives the question and a variable reply."],
      ["medium",2,"A routine opens a string menu and needs the test to select option three. Which handler sets the choice?","StrMenuHandler can return the index of the selected option."],
      ["hard",3,"A lookup opens a page modally. Which handler can simulate selecting a row and closing that modal page?","ModalPageHandler handles interaction with pages run modally."]
    ]);

  topic("test", "handler-report", "Choose test handlers for reports and notifications", "developer/devenv-creating-handler-methods",
    ["ReportHandler","RequestPageHandler","SendNotificationHandler","RecallNotificationHandler"], [
      ["hard",0,"A test verifies that a report is requested but should replace the entire report run, including its request page. Which handler fits?","ReportHandler substitutes for the full report execution and its request page."],
      ["hard",1,"A test should populate request filters and then allow normal report execution. Which handler should it use without also defining a ReportHandler for that run?","RequestPageHandler simulates the report request page without replacing the entire report."],
      ["medium",2,"Posting emits a notification. Which handler can check its contents when the code sends it?","SendNotificationHandler receives the notification sent by the application."],
      ["medium",3,"A workflow withdraws a notification after the condition clears. Which test handler handles that operation?","RecallNotificationHandler handles the call that recalls a notification."]
    ]);

  topic("test", "runner", "Implement test runner codeunits", "developer/devenv-testrunner-codeunits",
    ["OnRun","OnBeforeTestRun","OnAfterTestRun","TestIsolation"], [
      ["easy",0,"Which runner trigger should call the chosen test codeunits to start suite execution?","The runner's OnRun contains the calls that execute its test codeunits."],
      ["medium",1,"The runner needs to perform preprocessing immediately before each test method executes. Which trigger fits?","OnBeforeTestRun is invoked before the test method."],
      ["medium",2,"The runner must capture a pass or fail result after each test so CI can report it. Which trigger receives the outcome?","OnAfterTestRun exposes test results and replaces the automatic results message when implemented."],
      ["hard",3,"Two tests pass separately but fail together because records survive the previous case. Which runner property controls the rollback boundary?","TestIsolation controls whether database changes roll back per function or per codeunit."]
    ]);

  topic("test", "isolation", "Choose test isolation and transaction models", "developer/properties/devenv-testisolation-property",
    ["TestIsolation = Function","TestIsolation = Codeunit","TestIsolation = Disabled","Use independent setup for each test"], [
      ["medium",0,"Each test function must start without database changes left by the preceding function. Which runner isolation setting fits?","Function isolation rolls back database changes after every test method."],
      ["hard",1,"Test functions deliberately share database state within one codeunit, but the next test codeunit must start clean. What runner setting matches?","Codeunit isolation rolls back after a test codeunit finishes."],
      ["medium",2,"A runner should impose no extra rollback at the end of functions or codeunits. Which setting selects that behavior?","Disabled switches off the runner's test isolation."],
      ["hard",3,"A test fails when run alone because it expects another function to have inserted a setup row. Which design correction also works under Function isolation?","Each test should create or arrange the state it needs so order and rollback boundaries do not change its outcome."]
    ]);

  topic("test", "testpage", "Test page interactions", "developer/devenv-testing-pages",
    ["OpenNew","OpenEdit","OpenView","Trap"], [
      ["easy",0,"Which TestPage method opens a card for entering a new record?","OpenNew opens the page in create mode."],
      ["medium",1,"An existing item must be changed through page logic in a test. Which opening mode permits editing?","OpenEdit opens the test page in edit mode."],
      ["easy",2,"Which TestPage method opens a page in view mode for inspection?","OpenView opens the test page for viewing."],
      ["hard",3,"An action under test opens a second nonmodal page. The test must capture that very page instance instead of opening a separate one. What should it arrange beforehand?","Trap captures a subsequent opening of the corresponding page."]
    ]);

  topic("test", "toolkit", "Install and run the Test Toolkit", "developer/devenv-extension-advanced-example-test/",
    ["Import-TestToolkitToBCContainer","Get Test Codeunits","Run Selected","Inspect the Result column"], [
      ["easy",0,"A developer uses Microsoft's documented container helper workflow and needs the test toolkit installed in its Business Central container. Which command imports it?","Import-TestToolkitToBCContainer imports the toolkit into the specified container."],
      ["medium",1,"The test app is installed, but the Test Tool suite does not yet list its methods. Which action adds the desired codeunits?","Get Test Codeunits lets the user select test codeunits and list their methods."],
      ["medium",2,"A developer has selected a failing subset in the Test Tool and wants to rerun only those cases. Which action fits?","Run Selected executes the selected tests."],
      ["easy",3,"After running the suite in the Test Tool, how can the developer find which individual method failed?","The Result column records success or failure for the individual test methods."]
    ]);

  topic("test", "tele-config", "Configure telemetry", "administration/telemetry-enable-application-insights",
    ["An Azure Application Insights resource","The resource's connection string","The environment's telemetry setting in the administration center","Access to the resource's logs"], [
      ["easy",0,"Which Azure resource receives Business Central environment telemetry?","Application Insights ingests the telemetry emitted by Business Central."],
      ["medium",1,"A Business Central online administrator has created the destination resource. Which value identifies and connects the environment to that destination?","The Application Insights connection string configures the destination for telemetry."],
      ["medium",2,"Only one Business Central online environment should send environment telemetry to the new destination. Where should the administrator configure it?","Environment telemetry is configured for the selected environment in the Business Central administration center."],
      ["hard",3,"Telemetry is flowing, but an analyst cannot open the destination logs in Azure. What does the analyst need to query the data?","Access to Business Central alone does not grant Azure log access. The analyst needs the appropriate permissions on the monitoring resource."]
    ]);

  topic("test", "tele-custom", "Create custom telemetry events", "developer/devenv-instrument-application-for-telemetry-app-insights",
    ["EventId","Verbosity","TelemetryScope","Custom dimensions"], [
      ["easy",0,"What should stay stable so a dashboard can track the same custom AL signal across message wording changes?","EventId identifies the event independently of its readable message."],
      ["medium",1,"Which Session.LogMessage argument distinguishes an informational event from a warning?","Verbosity expresses the severity of the emitted message."],
      ["hard",2,"An extension publisher must determine whether a signal also goes to the environment's configured telemetry destination. Which argument controls this?","TelemetryScope controls the audience and destinations eligible to receive the signal."],
      ["medium",3,"A dashboard needs separate dimensions for operation type and workflow stage on each custom signal. Where should the extension put those structured values?","Custom dimensions attach named values to the event for filtering and grouping."]
    ]);

  topic("test", "tele-query", "Analyze telemetry with KQL", "administration/telemetry-analyze-with-kql",
    ["traces","pageViews","AppTraces","Kusto Query Language"], [
      ["easy",0,"In the Application Insights resource context, which table contains Business Central trace signals?","The Application Insights table for trace signals is traces."],
      ["medium",1,"In the same Application Insights context, which table records page-view telemetry?","pageViews holds page-view events in the Application Insights schema."],
      ["hard",2,"A working query against traces is moved into the Azure Log Analytics workspace context. What is the corresponding workspace table called?","Log Analytics names the corresponding table AppTraces."],
      ["easy",3,"Which language should a developer use in Azure Logs to filter and aggregate Business Central telemetry?","Azure application telemetry is queried using Kusto Query Language, or KQL."]
    ]);

  topic("test", "tele-interpreting", "Interpret monitoring queries", "administration/telemetry-analyze-with-kql",
    ["Filter rows with where","Choose output columns with project","Order by timestamp descending","Convert UTC timestamps into the reporting time zone"], [
      ["medium",0,"An analyst only wants traces for a particular extension event ID. Which KQL operation narrows the rows?","where keeps records satisfying a condition such as the chosen event ID."],
      ["medium",1,"A diagnostic export needs only timestamp, message and customDimensions. Which KQL operation selects those fields?","project chooses the output columns of a query."],
      ["medium",2,"Support needs the latest recorded events first. What ordering should its telemetry query use?","Descending timestamps put the most recent events at the top."],
      ["hard",3,"An overnight incident appears on different dates in the tenant's local calendar and a UTC telemetry query. What should the analyst do before grouping by local business day?","Business Central emits UTC timestamps. Convert them to the intended reporting time zone before assigning local dates."]
    ]);

  topic("test", "transactions", "Choose a test transaction model", "developer/methods-auto/transactionmodel/transactionmodel-option",
    ["AutoRollback","AutoCommit","None","A runner-level isolation policy"], [
      ["medium",0,"A test method's transaction should automatically roll back when it ends. Which TransactionModel option fits?","AutoRollback rolls back the test method's transaction on completion."],
      ["medium",1,"With runner isolation disabled, a test's transaction should automatically commit when the method ends. Which TransactionModel option fits?","AutoCommit commits at the end of the test method."],
      ["hard",2,"A TestPage scenario must model separate transactions for server calls made by a client, with no write transaction open in the test method itself. Which model fits?","None gives test-page calls their own transactions and disallows direct writes in the test method."],
      ["hard",3,"A team needs an additional rollback boundary after an entire test codeunit, independent of which method transaction model it declares. What sets that boundary?","The test runner defines isolation at function or codeunit level separately from method transaction settings."]
    ]);

  topic("test", "outcomes", "Interpret test execution results", "developer/devenv-test-codeunits-and-test-methods",
    ["The method fails and subsequent test methods can still run","The codeunit fails overall even if its remaining test methods pass","A handler method is created automatically","The method succeeds because the runner caught the error"], [
      ["medium",0,"An unexpected application error escapes one AL test method. Which answer describes what happens to the other methods?","An unhandled error fails that test method, and execution continues to later tests in the codeunit."],
      ["hard",1,"Nine test methods pass, but an assertion fails in the tenth. Which answer describes the overall codeunit result?","One failing test method marks the test codeunit as failed overall. Counts of passing methods do not override that failure."]
    ]);

  topic("integrate", "http-objects", "Apply HTTP classes", "developer/devenv-httpclient",
    ["HttpClient","HttpRequestMessage","HttpResponseMessage","HttpContent"], [
      ["easy",0,"Which AL type sends an outgoing HTTP request to an external service?","HttpClient performs the outbound HTTP operation."],
      ["medium",1,"A developer must assemble an outgoing method, URI, headers and body before sending. Which object represents that request?","HttpRequestMessage carries the method, target and request contents."],
      ["easy",2,"Which type receives the status and response sent back by the remote endpoint?","HttpResponseMessage represents the external service's HTTP response."],
      ["medium",3,"Which AL type should hold the JSON payload and its content headers for a POST?","HttpContent represents the message body and its associated content headers."]
    ]);

  topic("integrate", "http-errors", "Diagnose outgoing REST requests", "developer/devenv-httpclient",
    ["Enable Allow HttpClient Requests for the extension","Check the Boolean result of the send operation","Inspect the HTTP response status","Set Content-Type on the content headers"], [
      ["easy",0,"The platform says an outgoing request is blocked for the installed extension before it reaches the partner service. Which extension setting should the admin inspect?","Outgoing calls require Allow HttpClient Requests for the applicable extension."],
      ["hard",1,"A request might fail before an HTTP response exists. What should code check before attempting to read a response object?","HttpClient can report a platform or transport failure through its Boolean result."],
      ["medium",2,"The external service received the request and returned 404. What distinguishes that from a failure to send?","The returned HTTP status identifies the remote service's outcome after transport succeeded."],
      ["hard",3,"A service rejects a JSON payload with an unsupported media type. Where should the AL caller declare application/json for that payload?","Content-Type describes the body and belongs in the HttpContent headers."]
    ]);

  topic("integrate", "request-methods", "Configure outgoing messages", "developer/methods-auto/httprequestmessage/httprequestmessage-data-type",
    ["SetRequestUri","Method","GetHeaders","Content"], [
      ["easy",0,"Which HttpRequestMessage method sets the URL of the external endpoint?","SetRequestUri assigns the destination URI."],
      ["medium",1,"A carrier endpoint requires PATCH. Which request member controls the HTTP verb?","Method sets the verb sent with the request."],
      ["medium",2,"A request needs a correlation identifier in a normal HTTP request header. Which method obtains the collection to update?","GetHeaders returns the request-level header collection."],
      ["medium",3,"An HttpContent value already holds a serialized JSON document. Which request member associates it with the outbound message?","The Content member holds the body of the request."]
    ]);

  topic("integrate", "response-methods", "Read external REST responses", "developer/methods-auto/httpresponsemessage/httpresponsemessage-data-type",
    ["IsSuccessStatusCode","HttpStatusCode","Content","ReasonPhrase"], [
      ["easy",0,"Which response method recognizes successful HTTP status codes as a class?","IsSuccessStatusCode reports whether the status is in the successful range."],
      ["hard",1,"A retry policy must distinguish HTTP 429 from HTTP 403. Which response value should determine the branch?","The numeric status code identifies the exact protocol outcome."],
      ["medium",2,"A service returned a JSON document describing a validation error. Which response member gives access to its body?","The Content member provides the response body for reading."],
      ["medium",3,"A diagnostic view wants the optional human-readable status phrase sent with an HTTP response. Which member supplies it?","ReasonPhrase returns the textual status description when one is available."]
    ]);

  topic("integrate", "json-object", "Create and parse JSON objects", "developer/methods-auto/jsonobject/jsonobject-data-type",
    ["ReadFrom","Get","Add","WriteTo"], [
      ["easy",0,"An input stream contains a JSON object. Which JsonObject method parses that input?","ReadFrom reads JSON text or a stream into the object."],
      ["medium",1,"An object is already parsed. Which method retrieves the JsonToken belonging to its shipmentId property?","Get looks up a property by its key."],
      ["medium",2,"A request object needs a new named property that does not already exist. Which method should insert it?","Add creates a new key-value member."],
      ["easy",3,"The AL code has built a JsonObject and needs its serialized text to send. Which method writes the JSON representation?","WriteTo serializes the JSON object to a destination."]
    ]);

  topic("integrate", "json-array", "Work with JSON arrays", "developer/methods-auto/jsonarray/jsonarray-data-type",
    ["Index 0","Index 1","Index 2","Index 3"], [
      ["easy",0,"In a JsonArray holding three stops, which index retrieves the first stop?","JsonArray uses zero-based indexing."],
      ["medium",2,"A JSON array holds exactly three elements. What index retrieves its last element?","The last valid index is Count minus one, which is two."],
      ["hard",1,"A JsonArray initially contains A, B and C. After removing index 0, which index now retrieves C?","Removing A shifts B to index zero and C to index one."],
      ["hard",3,"A JsonArray has three entries. After appending one tracking event, at what index is the new event stored?","The three old entries occupy indices zero through two, so the appended entry occupies index three."]
    ]);

  topic("integrate", "json-token", "Handle JSON token shapes", "developer/methods-auto/jsontoken/jsontoken-data-type",
    ["IsObject","IsArray","IsValue","AsObject"], [
      ["easy",0,"Before treating a token as a map with named properties, which predicate checks its shape?","IsObject identifies a JSON object token."],
      ["medium",1,"A partner may send lines either as an array or as another shape. Which predicate checks for a collection of elements?","IsArray checks whether the token represents a JSON array."],
      ["medium",2,"A parser expects a leaf JSON value instead of an object or array. Which predicate checks that category?","IsValue identifies a token represented by JsonValue."],
      ["hard",3,"A token has passed an IsObject check. What conversion exposes its named fields through JsonObject methods?","AsObject returns the object representation of an object-shaped token."]
    ]);

  topic("integrate", "api-type", "Choose an AL API object", "developer/devenv-api",
    ["An API page","An API query","Create a new custom API endpoint","A normal UI page extension"], [
      ["easy",0,"A REST integration needs to create and update rows in a custom table through a versioned resource. Which AL API object supports these operations?","An API page supports reading and writing records when its permissions and properties allow the operations."],
      ["medium",1,"An integration needs a read-only feed joining multiple related tables. Which API object is designed for this?","An API query reads data from related dataitems and exposes the result as an endpoint."],
      ["hard",2,"A consumer needs extra fields unsupported by a standard API page. The extension must expose a versioned API contract. What should it do?","API pages and API queries cannot currently be extended. A new custom endpoint can expose the required fields."],
      ["medium",3,"An integration is already correct, but a person entering the same information needs an additional field on a standard card in the web client. What should change?","A UI page extension changes the interactive card. API objects have no interactive user interface."]
    ]);

  topic("integrate", "api-endpoint", "Define a custom API contract", "developer/devenv-develop-custom-api",
    ["APIPublisher","APIGroup","APIVersion","EntitySetName"], [
      ["easy",0,"Which API page property identifies the publisher's segment in the custom API route?","APIPublisher names the API publisher in the route."],
      ["medium",1,"A publisher wants the route segment called logistics to group several endpoints. Which property controls that grouping?","APIGroup supplies the group segment for related custom APIs."],
      ["medium",2,"Clients should explicitly target v2.0 of a custom API. Which property declares the API contract version?","APIVersion supplies the exposed version or versions of the API."],
      ["hard",3,"The API has a singular entity name, but the collection path must be called inspections. Which property determines that collection name?","EntitySetName identifies the collection in the API metadata and URL."]
    ]);

  topic("integrate", "api-record", "Design identifiable API resources", "developer/devenv-develop-custom-api",
    ["Use SystemId as ODataKeyFields","Expose the key as an API field","Define a linked API part","Use a stable published entity name"], [
      ["medium",0,"An integration must keep addressing the same record after a user renames its business number. Which key design does Microsoft recommend?","SystemId is a stable GUID and is suited to identifying an individual API resource."],
      ["medium",1,"A consumer must be able to read and retain the entity identifier from the API payload. What should the API page expose?","The key needs to appear as a field in the API contract for clients to use its value."],
      ["hard",2,"A custom API should let clients navigate from a header to its related lines through metadata. Which design expresses the relationship?","A linked API part defines the relationship to the subordinate collection."],
      ["hard",3,"A translator suggests using localized resource identifiers so the same API entity has a different name in each language. Which approach preserves the service metadata contract?","Keep entity names stable across languages. Localizable display captions can be supplied separately."]
    ]);

  topic("integrate", "bound", "Create bound OData actions", "developer/devenv-creating-and-interacting-with-odatav4-bound-action",
    ["Add ServiceEnabled to the page procedure","Invoke the action on a specific entity URL","Populate WebServiceActionContext","Specify the Created action result"], [
      ["easy",0,"A page procedure implements a custom OData action for one invoice. Which attribute publishes it as a service-enabled procedure?","ServiceEnabled exposes the procedure as a web service action."],
      ["medium",1,"A client must invoke Copy for invoice A rather than invoice B. How does it identify the record for the bound action?","A bound action is invoked on the resource identified in the entity URL."],
      ["hard",2,"After copying an invoice, the response must identify the new record. Which object should the procedure populate with the entity and its key?","WebServiceActionContext communicates the target object, entity key and outcome back to the service."],
      ["hard",3,"A bound action creates a new invoice and supplies its resource identity. Which result setting reports creation to the client?","WebServiceActionResultCode::Created indicates a newly created resource."]
    ]);

  topic("integrate", "unbound", "Implement unbound OData actions", "developer/devenv-creating-and-interacting-with-odatav4-unbound-action",
    ["A published codeunit procedure","A bound action on a page","An HTTP POST to the unbound action","Named JSON parameters in the request body"], [
      ["easy",0,"A caller needs a calculation callable through OData without selecting a table record. Which AL artifact can provide an unbound action?","A procedure in a codeunit published as an OData web service can expose an operation independent of an entity instance."],
      ["medium",1,"A business operation instead must act on the one invoice identified in the resource URL. Which action type fits that requirement?","Bound actions receive their context from the addressed entity."],
      ["medium",2,"A client knows the public unbound action name. How does it execute that operation rather than read its metadata?","A POST to the action endpoint invokes the published procedure."],
      ["hard",3,"An unbound OData action accepts two ordinary scalar arguments. Where should a JSON client supply their values when invoking it?","The POST body supplies a JSON object with the named action parameters."]
    ]);

  topic("integrate", "read-scale", "Use read scale-out for APIs", "developer/properties/devenv-dataaccessintent-property",
    ["DataAccessIntent = ReadOnly","DataAccessIntent = ReadWrite","Treat replica routing as a hint","Expose the read-only query directly as an API or OData feed"], [
      ["easy",0,"A read-only API query may read a replica to reduce load on the primary. Which access intent declares that use?","ReadOnly signals that a read-only connection is sufficient."],
      ["medium",1,"An operation must persist changes. Which access intent is consistent with database writes?","ReadWrite indicates that the operation requires a writable database connection."],
      ["hard",2,"A read-only endpoint still executes on the primary in one environment. How should the developer interpret that observation?","ReadOnly permits replica use when available. It does not guarantee a secondary connection."],
      ["hard",3,"A developer calls a query midway through an existing writable AL transaction and expects the server to switch connections. Which deployment path actually lets query-level read intent apply fully?","The documented routing applies to directly exposed feeds. The server does not move a transaction to a replica midway through execution."]
    ]);

  topic("integrate", "storage-scope", "Scope isolated storage", "developer/methods-auto/datascope/datascope-option",
    ["Module","Company","User","CompanyAndUser"], [
      ["easy",0,"An extension needs one isolated setting available to its own code across all users and companies. Which DataScope fits?","Module scopes data to the extension irrespective of user and company."],
      ["medium",1,"All users of one company should share an integration setting, with a different value in each company. Which scope fits?","Company isolates the extension's value by company while sharing it among that company's users."],
      ["medium",2,"Each user needs a personal setting that follows them across companies within the app. Which scope fits?","User restricts the value by user without also restricting it by company."],
      ["hard",3,"One user has different external accounts in two companies, and other users have different accounts again. Which scope separates both dimensions?","CompanyAndUser restricts the value to the combination of the current company and user."]
    ]);

  topic("integrate", "storage-method", "Protect data using isolated storage", "developer/devenv-isolated-storage",
    ["SetEncrypted","Get","Contains","Delete"], [
      ["easy",0,"A short external secret is within the documented size limit and should be encrypted when entered into isolated storage. Which method fits?","SetEncrypted encrypts and stores the value for the selected key and scope."],
      ["medium",1,"An extension knows an isolated key and scope and needs to retrieve the stored value. Which method reads it?","Get retrieves the value associated with the key in that scope."],
      ["medium",2,"A setup page should indicate whether a credential has been configured without retrieving its value. Which method performs the check?","Contains checks whether the key exists."],
      ["hard",3,"An integration is disconnected. Which method removes the saved value for its key in the original scope?","Delete removes the specified isolated-storage entry."]
    ]);

  topic("integrate", "copilot", "Build a Copilot capability in AL", "developer/ai-build-capability-in-al",
    ["Register the Copilot capability","Use the System.AI module","Supply a system metaprompt","Add the user's task as a user message"], [
      ["medium",0,"A feature's AL code exists, but administrators need to manage it on the Copilot capabilities page. What should its installation or upgrade logic do?","Registering the capability makes it known to Business Central's capability management."],
      ["easy",1,"Which Business Central module supplies AL objects for communicating with Azure OpenAI for an extension capability?","The System Application's System.AI module exposes the supported AL integration."],
      ["hard",2,"A drafting feature must state its persistent instructions about response structure before adding the user's request. Where should those instructions go?","A system metaprompt specifies the behavior and constraints expected of the model."],
      ["medium",3,"A user describes one shipment they want summarized. How should that task-specific input enter the chat completion request?","A user message supplies the current task separately from the developer's system instructions."]
    ]);

  topic("integrate", "prompt-dialog", "Build Copilot user experiences", "developer/devenv-page-type-promptdialog",
    ["Prompt","Content","PromptOptions","PromptGuide"], [
      ["easy",0,"Which PromptDialog layout area holds a user's free-form input before generation?","Prompt contains the input controls used to describe the requested generation."],
      ["medium",1,"Which PromptDialog layout area should display the generated draft for review?","Content presents the generated output to the user."],
      ["medium",2,"A user should choose from predefined tone settings before content is generated. Which layout area accepts these option fields?","PromptOptions holds option fields that configure generation."],
      ["hard",3,"A developer wants a menu of example instructions users can pick to populate the prompt. Which action area provides that menu?","PromptGuide contains predefined prompt actions shown in prompt mode."]
    ]);

  topic("integrate", "agents", "Create and test agents", "ai/ai-development-toolkit-agent-create",
    ["Adjust the agent's permission sets","Revise the agent's natural-language instructions","Grant the agent designer diagnostic access","Change the agent's display name"], [
      ["medium",0,"A custom agent has instructions to read an order but lacks authorization to the underlying data. What change should grant the required access within its role?","An agent has permission sets controlling the data and actions it can access. Give it the specific rights the task requires."],
      ["hard",1,"An agent can access the correct records, but it consistently chooses the wrong next step after a partial receipt. Which change most directly addresses its decision and can be retested?","The agent's instructions guide its behavior. Refine the condition and expected action, then repeat the scenario."]
    ]);

  return bank;
})();
if (typeof module !== 'undefined') module.exports = ExamMB820;
