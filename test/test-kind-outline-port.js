/*\
title: $:/plugins/rimir/kind-outline-port/test/test-kind-outline-port.js
type: application/javascript
tags: [[$:/tags/test-spec]]

Tests for kind-outline-port: Externalize as <kind>, kind's bar in the part overlay, labels on typed parts.

\*/
"use strict";

describe("kind-outline-port", function() {

	var CONTRIBUTOR = "$:/plugins/rimir/kind-outline-port/externalize-as",
		SEL = "$:/temp/rimir/outline/selection/";

	// The tiddlers of kind, outline and this plugin (and their config), copied into each test wiki
	function pluginTiddlers() {
		return $tw.wiki.filterTiddlers("[all[shadows]prefix[$:/plugins/rimir/kind/]] [all[shadows]prefix[$:/plugins/rimir/outline/]] " +
			"[all[shadows]prefix[$:/plugins/rimir/kind-outline-port/]] [all[shadows]prefix[$:/config/rimir/kind]] " +
			"[all[shadows]prefix[$:/config/shortcuts/outline-]] [all[shadows]prefix[$:/config/rimir/outline/]]").map(function(title) {
			return $tw.wiki.getTiddler(title).fields;
		});
	}

	// Fixture kinds: task (status with a default, a free parent, title = caption), note (parent, inform), pinned
	// (a child kind whose parent must be a topic)
	var KINDS = [
		{title: "Kind task", "kind.type": "task", "kind.caption": "Task", "kind.icon": "T!", "kind.stream-fields": "status",
			"kind.title-formula": "[get[caption]]",
			"kind.fields": JSON.stringify([{key: "status", typed: "enum", options: ["open", "done"], "default": "[[open]]"},
				{key: "parent", typed: "ref", caption: "Subject"}])},
		{title: "Kind note", "kind.type": "note", "kind.caption": "Note", "kind.stream-fields": "inform",
			"kind.title-formula": "[get[caption]addprefix[note ]]",
			"kind.fields": JSON.stringify([{key: "parent", typed: "ref"}, {key: "inform", typed: "ref", cardinality: "multi"}])},
		{title: "Kind pinned", "kind.type": "pinned", "kind.caption": "Pinned", "kind.parent-kinds": "topic",
			"kind.title-formula": "[get[caption]addprefix[pinned ]]",
			"kind.fields": JSON.stringify([{key: "parent", typed: "ref"}])}
	];

	function findWidget(widget, type) {
		if(widget.parseTreeNode && widget.parseTreeNode.type === type) {
			return widget;
		}
		for(var i = 0; i < (widget.children || []).length; i++) {
			var found = findWidget(widget.children[i], type);
			if(found) {
				return found;
			}
		}
		return null;
	}

	function elements(node, out) {
		out = out || [];
		(node.children || []).forEach(function(child) {
			if(child.nodeType === 1) {
				out.push(child);
				elements(child, out);
			}
		});
		return out;
	}

	function byClass(node, cls) {
		return elements(node).filter(function(el) {
			return (el.attributes["class"] || "").split(" ").indexOf(cls) !== -1;
		});
	}

	function render(text, others, awake) {
		var wiki = new $tw.Wiki();
		wiki.addTiddlers(pluginTiddlers().concat(KINDS, [{title: "T", text: text}], others || []));
		wiki.addIndexersToWiki();
		var parser = wiki.parseText("text/vnd.tiddlywiki",
				"<$outline tiddler=\"T\"><$transclude $tiddler=\"T\" $mode=\"block\"/></$outline>", {parseAsInline: false}),
			root = wiki.makeWidget(parser, {document: $tw.fakeDocument}),
			container = $tw.fakeDocument.createElement("div");
		root.render(container, null);
		var r = {root: root, container: container, wiki: wiki, widget: findWidget(root, "outline")};
		if(awake !== false) {
			r.widget.wake();
		}
		r.idOf = function(source) {
			var m = r.widget.model;
			for(var i = 0; i < m.units.length; i++) {
				if(m.text.substring(m.units[i].start, m.units[i].end) === source) {
					return i;
				}
			}
			throw new Error("no unit " + source);
		};
		r.refresh = function(titles) {
			var changes = {};
			$tw.utils.each(titles, function(t) { changes[t] = {modified: true}; });
			root.refresh(changes);
		};
		return r;
	}

	function asEntries(r, source) {
		r.widget.select(r.idOf(source));
		return r.widget.menuEntries(r.idOf(source)).filter(function(e) { return e.action === "externalize-as"; });
	}

	describe("Externalize as <kind>", function() {

		it("offers the configured kinds that exist, labelled with the kind's caption", function() {
			var r = render("* T\n** decide budget");
			expect(asEntries(r, "** decide budget").map(function(e) { return e.text; }))
				.toEqual(["Externalize as Note", "Externalize as Task"]);
			r.wiki.addTiddler({title: "$:/config/rimir/kind-outline-port/externalize-kinds", text: "task missing"});
			expect(asEntries(r, "** decide budget").map(function(e) { return e.entry; })).toEqual(["task"]);
		});

		it("creates an instance through kind: title formula, defaults, caption from the first line, parent = host, the part's text", function() {
			var r = render("* T\n** ''decide'' budget\n*** ask Anna");
			r.widget.select(r.idOf("** ''decide'' budget"));
			r.widget.externalizeAs(CONTRIBUTOR, "task");
			var part = r.wiki.getTiddler("decide budget");
			expect(part && part.fields["kind.type"]).toBe("task");
			expect(part.fields.caption).toBe("decide budget");
			expect(part.fields.status).toBe("open");
			expect(part.fields.parent).toBe("T");
			expect(part.fields.text).toBe("''decide'' budget\n\n* ask Anna");
			expect(r.wiki.getTiddlerText("T")).toBe("* T\n** <$transclude $tiddler=\"decide budget\" $mode=\"block\"/>");
			expect(r.wiki.tiddlerExists("$:/temp/rimir/kind-outline-port/draft")).toBe(false);
			// One undo step takes all of it back
			r.widget.undoStep(true);
			expect(r.wiki.getTiddlerText("T")).toBe("* T\n** ''decide'' budget\n*** ask Anna");
			expect(r.wiki.tiddlerExists("decide budget")).toBe(false);
		});

		it("parent only where the kind allows the host (a child kind needs one of its parent kinds)", function() {
			var r = render("* x\n* y");
			r.widget.select(r.idOf("* x"));
			r.widget.externalizeAs(CONTRIBUTOR, "pinned");
			expect(r.wiki.getTiddler("pinned x").fields.parent).toBeUndefined();
			var t = render("* x\n* y", [{title: "T", text: "* x\n* y", "kind.type": "topic"}]);
			t.widget.select(t.idOf("* x"));
			t.widget.externalizeAs(CONTRIBUTOR, "pinned");
			expect(t.wiki.getTiddler("pinned x").fields.parent).toBe("T");
		});
	});

	describe("part label", function() {

		it("a typed part shows the kind's icon, caption and stream-field values, also while idle; untyped parts none", function() {
			var r = render("* a\n* <$transclude $tiddler=\"X\" $mode=\"block\"/>\n\n{{U}}\n", [
				{title: "X", text: "x", "kind.type": "task", caption: "x", status: "open"}, {title: "U", text: "u"}], false);
			var labels = byClass(r.container, "rr-ol-part-label").map(function(el) { return el.textContent.replace(/\s+/g, " ").trim(); });
			expect(labels).toEqual(["T! Task · open"]);
		});

		it("switched off: no label", function() {
			var r = render("{{X}}\n", [{title: "X", text: "x", "kind.type": "task", status: "open"},
				{title: "$:/config/rimir/kind-outline-port/labels", text: "no"}], false);
			expect(byClass(r.container, "rr-ol-part-label").length).toBe(0);
		});
	});

	describe("overlay bar", function() {

		function opened(others) {
			var r = render("p\n\n{{X}}\n", [{title: "X", text: "* x", "kind.type": "task", status: "open"}].concat(others || []));
			r.widget.select(r.idOf("{{X}}"));
			r.widget.openTransclusion(false);
			return r;
		}

		it("shows kind's field bar for the opened part", function() {
			var r = opened(),
				bar = byClass(r.widget.overlay.element, "rr-ol-overlay-bar")[0];
			expect(byClass(bar, "kind-field-bar").length).toBe(1);
		});

		it("switched off: no bar", function() {
			var r = opened([{title: "$:/config/rimir/kind-outline-port/overlay-bar", text: "no"}]),
				bar = byClass(r.widget.overlay.element, "rr-ol-overlay-bar")[0];
			expect(byClass(bar, "kind-field-bar").length).toBe(0);
		});
	});
});

