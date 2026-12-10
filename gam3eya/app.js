(function () {
    var KEY = 'gami.v1';

    var SEED = {
        members: [
            { id: 'm1', name: 'أحمد', amount: 1000, paidAmount: 1000 },
            { id: 'm2', name: 'محمود', amount: 1000, paidAmount: 600 },
            { id: 'm3', name: 'سارة', amount: 750, paidAmount: 0 },
            { id: 'm4', name: 'كريم', amount: 500, paidAmount: 250 },
            { id: 'm5', name: 'هدى', amount: 1200, paidAmount: 0 }
        ],
        ops: [
            { id: 'o1', name: 'فادي', kind: 'باقة نت', amount: 120, returned: false, day: '5/12' },
            { id: 'o2', name: 'محمود', kind: 'شحن رصيد', amount: 50, returned: true, day: '6/12' },
            { id: 'o3', name: 'فادي', kind: 'شحن رصيد', amount: 30, returned: false, day: '8/12' }
        ]
    };

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function load() {
        var data = null;
        try {
            var raw = localStorage.getItem(KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.ops)) data = parsed;
            }
        } catch (error) { /* storage blocked: use the demo */ }

        if (!data) return clone(SEED);

        var fallback = Number(data.amount) || 0;
        data.members.forEach(function (member) {
            if (typeof member.amount !== 'number') member.amount = fallback;
            if (typeof member.paidAmount !== 'number') member.paidAmount = member.paid ? member.amount : 0;
            delete member.paid;
        });
        delete data.amount;
        return data;
    }

    var state = load();
    var kind = 'شحن رصيد';
    var focusId = null;

    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { /* private mode */ }
    }

    function money(value) {
        return Number(value || 0).toLocaleString('en-US') + ' ج.م';
    }

    function num(value) {
        return Number(value || 0).toLocaleString('en-US');
    }

    function digits(value) {
        return Number(String(value).replace(/[^0-9]/g, '')) || 0;
    }

    function uid() {
        return Math.random().toString(36).slice(2, 9);
    }

    function today() {
        var now = new Date();
        return now.getDate() + '/' + (now.getMonth() + 1);
    }

    function esc(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
        });
    }

    function jamTotals() {
        var total = 0;
        var collected = 0;
        var settled = 0;
        state.members.forEach(function (member) {
            total += member.amount;
            collected += member.paidAmount;
            if (member.paidAmount >= member.amount && member.amount > 0) settled += 1;
        });
        return { settled: settled, total: total, collected: collected, left: total - collected };
    }

    function debts() {
        var map = {};
        state.ops.forEach(function (op) {
            if (op.returned) return;
            map[op.name] = (map[op.name] || 0) + op.amount;
        });
        return Object.keys(map).map(function (name) {
            return { name: name, amount: map[name] };
        }).sort(function (a, b) { return b.amount - a.amount; });
    }

    function opTotals() {
        var spent = 0, back = 0;
        state.ops.forEach(function (op) {
            spent += op.amount;
            if (op.returned) back += op.amount;
        });
        return { spent: spent, back: back, out: spent - back };
    }

    function stats(items) {
        return '<div class="gami-stats">' + items.map(function (item) {
            var tone = item.tone ? ' is-' + item.tone : '';
            return '<div class="gami-stat"><span class="gami-stat-label">' + esc(item.label) +
                '</span><span class="gami-stat-value' + tone + '">' + esc(item.value) + '</span></div>';
        }).join('') + '</div>';
    }

    function bar(value, max) {
        var percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
        return '<div class="gami-bar" role="img" aria-label="اتلم ' + percent + ' بالمئة من المطلوب">' +
            '<div class="gami-bar-fill" style="width:' + percent + '%"></div></div>';
    }

    function jamView() {
        var totals = jamTotals();

        var rows = state.members.map(function (member) {
            var rest = Math.max(0, member.amount - member.paidAmount);
            var done = member.amount > 0 && member.paidAmount >= member.amount;
            return '<div class="gami-trow">' +
                '<div class="gami-tname"><span class="gami-name">' + esc(member.name) + '</span>' +
                '<button type="button" class="gami-x" data-act="del-member" data-id="' + member.id + '" aria-label="امسح ' + esc(member.name) + '">×</button></div>' +
                '<input class="gami-cell-input" id="amount-' + member.id + '" data-act="member-amount" data-id="' + member.id +
                '" inputmode="numeric" value="' + member.amount + '" aria-label="المطلوب من ' + esc(member.name) + '">' +
                '<input class="gami-cell-input' + (member.paidAmount > 0 ? ' is-paid' : '') + '" id="paid-' + member.id +
                '" data-act="member-paid" data-id="' + member.id + '" inputmode="numeric" value="' + member.paidAmount +
                '" aria-label="دفع ' + esc(member.name) + '">' +
                '<span class="gami-cell-rest' + (rest > 0 ? ' is-due' : '') + '">' + num(rest) + '</span>' +
                '<span class="gami-status' + (done ? ' is-done' : '') + '">' + (done ? 'تم' : 'لسه') + '</span>' +
                '</div>';
        }).join('');

        return '<div class="gami-block">' +
            stats([
                { label: 'المفروض يتلم', value: money(totals.total) },
                { label: 'اتلم', value: money(totals.collected), tone: 'teal' },
                { label: 'الباقي', value: money(totals.left), tone: totals.left > 0 ? 'red' : '' }
            ]) +
            bar(totals.collected, totals.total) +
            '<p class="gami-note">خلص ' + totals.settled + ' من ' + state.members.length + '</p>' +
            '</div>' +
            '<div class="gami-block">' +
            '<h2 class="gami-h">الأعضاء ومبالغهم</h2>' +
            (state.members.length
                ? '<div class="gami-table-head"><span>الاسم</span><span>المطلوب</span><span>دفع</span><span>الباقي</span><span>الحالة</span></div>' +
                  '<div class="gami-table">' + rows + '</div>'
                : '<p class="gami-empty">لسه مفيش أعضاء. اكتب الاسم والمبلغ تحت وابدأ.</p>') +
            '<div class="gami-add gami-add-member">' +
            '<input class="gami-input" id="member-name" placeholder="اسم العضو">' +
            '<input class="gami-input" id="member-amount" inputmode="numeric" placeholder="المبلغ">' +
            '<button type="button" class="gami-btn" data-act="add-member">ضيف</button></div>' +
            '<p class="gami-hint">اكتب المطلوب ودفع كام لكل واحد، والباقي والحالة بيتحسبوا لوحدهم. أي رقم في الجدول تقدر تعدّله في أي وقت.</p>' +
            '</div>';
    }

    function creditView() {
        var totals = opTotals();
        var people = debts();

        var peopleRows = people.length ? '<div class="gami-block"><h2 class="gami-h">على كل واحد</h2><div class="gami-rows">' +
            people.map(function (person) {
                return '<div class="gami-row"><div class="gami-row-main"><span class="gami-name">' + esc(person.name) + '</span></div>' +
                    '<span class="gami-amount is-red">' + money(person.amount) + '</span></div>';
            }).join('') + '</div></div>' : '';

        var opRows = state.ops.slice().reverse().map(function (op) {
            return '<div class="gami-row' + (op.returned ? ' is-paid' : '') + '">' +
                '<div class="gami-row-main"><span class="gami-name">' + esc(op.name) + '</span>' +
                '<span class="gami-sub">' + esc(op.kind) + ' · ' + esc(op.day) + '</span></div>' +
                '<div class="gami-row-actions">' +
                '<span class="gami-amount">' + money(op.amount) + '</span>' +
                '<button type="button" class="gami-pill' + (op.returned ? ' is-on' : '') + '" data-act="toggle-op" data-id="' + op.id + '" aria-pressed="' + op.returned + '">' +
                (op.returned ? 'رجّع' : 'لسه') + '</button>' +
                '<button type="button" class="gami-x" data-act="del-op" data-id="' + op.id + '" aria-label="امسح عملية ' + esc(op.name) + '">×</button>' +
                '</div></div>';
        }).join('');

        var chips = ['شحن رصيد', 'باقة نت'].map(function (item) {
            return '<button type="button" class="gami-chip' + (kind === item ? ' is-on' : '') + '" data-act="kind" data-kind="' + item + '" aria-pressed="' + (kind === item) + '">' + item + '</button>';
        }).join('');

        return '<div class="gami-block">' + stats([
            { label: 'دفعت', value: money(totals.spent) },
            { label: 'رجعلك', value: money(totals.back), tone: 'teal' },
            { label: 'لسه على الناس', value: money(totals.out), tone: totals.out > 0 ? 'red' : '' }
        ]) + '</div>' +
            '<div class="gami-block"><h2 class="gami-h">عملية جديدة</h2>' +
            '<div class="gami-form">' +
            '<input class="gami-input" id="op-name" placeholder="اسم الشخص">' +
            '<div class="gami-chips" role="group" aria-label="نوع العملية">' + chips + '</div>' +
            '<div class="gami-add"><input class="gami-input" id="op-amount" inputmode="numeric" placeholder="المبلغ">' +
            '<button type="button" class="gami-btn" data-act="add-op">سجّلها</button></div>' +
            '</div></div>' +
            peopleRows +
            '<div class="gami-block"><h2 class="gami-h">العمليات</h2>' +
            (state.ops.length ? '<div class="gami-rows">' + opRows + '</div>' : '<p class="gami-empty">لسه مفيش عمليات. سجّل أول شحن فوق.</p>') +
            '</div>';
    }

    function cardView() {
        var jam = jamTotals();
        var totals = opTotals();
        var people = debts();
        var top = people[0];

        return '<div class="gami-card">' +
            '<div class="gami-card-top"><span>الجمعية والرصيد</span><span class="gami-card-date">' + today() + '</span></div>' +
            '<div class="gami-card-hero"><span class="gami-card-label">لسه على الناس</span>' +
            '<span class="gami-card-number">' + money(totals.out) + '</span>' +
            '<span class="gami-card-sub">' + (people.length ? 'على ' + people.length + (people.length === 1 ? ' شخص' : ' أشخاص') : 'محدش عليه حاجة') + '</span></div>' +
            '<div class="gami-card-rows">' +
            '<div class="gami-card-row"><span>أكبر واحد عليه</span><span class="gami-card-row-value">' + (top ? esc(top.name) + ' · ' + money(top.amount) : 'مفيش') + '</span></div>' +
            '<div class="gami-card-row"><span>الجمعية</span><span class="gami-card-row-value">اتلم ' + money(jam.collected) + ' من ' + money(jam.total) + '</span></div>' +
            '<div class="gami-card-row"><span>الباقي في الجمعية</span><span class="gami-card-row-value">' + money(jam.left) + '</span></div>' +
            '<div class="gami-card-row"><span>آخر عملية</span><span class="gami-card-row-value">' +
            (state.ops.length ? esc(state.ops[state.ops.length - 1].name) + ' · ' + money(state.ops[state.ops.length - 1].amount) : 'مفيش') +
            '</span></div></div>' +
            '<div class="gami-card-foot">' + bar(jam.collected, jam.total) +
            '<span class="gami-note">خلص ' + jam.settled + ' من ' + state.members.length + ' في الجمعية</span></div>' +
            '</div>' +
            '<div class="gami-links"><a class="gami-link" href="#/">افتح الجمعية</a><a class="gami-link" href="#/credit">افتح الرصيد والباقات</a></div>' +
            '<div class="gami-links"><button type="button" class="gami-link" data-act="reset">امسح البيانات التجريبية</button></div>';
    }

    function route() {
        var hash = (location.hash || '#/').replace(/^#/, '');
        if (hash.indexOf('/credit') === 0) return 'credit';
        if (hash.indexOf('/card') === 0) return 'card';
        return 'jam';
    }

    function render() {
        var current = route();
        var view = document.getElementById('view');
        view.innerHTML = current === 'credit' ? creditView() : current === 'card' ? cardView() : jamView();

        Array.prototype.forEach.call(document.querySelectorAll('.gami-tab'), function (tab) {
            var href = tab.getAttribute('href');
            var match = (href === '#/' && current === 'jam') ||
                (href === '#/credit' && current === 'credit') ||
                (href === '#/card' && current === 'card');
            tab.classList.toggle('is-on', match);
            if (match) { tab.setAttribute('aria-current', 'page'); } else { tab.removeAttribute('aria-current'); }
        });

        if (focusId) {
            var field = document.getElementById(focusId);
            if (field && field.focus) {
                field.focus();
                if (field.setSelectionRange) {
                    var end = field.value.length;
                    try { field.setSelectionRange(end, end); } catch (error) { /* not a text field */ }
                }
            }
            focusId = null;
        }
    }

    function update(mutate) {
        mutate(state);
        save();
        render();
    }

    document.addEventListener('click', function (event) {
        var target = event.target.closest('[data-act]');
        if (!target) return;
        var act = target.getAttribute('data-act');
        var id = target.getAttribute('data-id');

        if (act === 'del-member') {
            update(function (draft) {
                draft.members = draft.members.filter(function (member) { return member.id !== id; });
            });
        } else if (act === 'add-member') {
            var nameField = document.getElementById('member-name');
            var amountField = document.getElementById('member-amount');
            var name = nameField ? nameField.value.trim() : '';
            var amount = digits(amountField ? amountField.value : '');
            if (!name) { if (nameField) nameField.focus(); return; }
            if (amount <= 0) { if (amountField) amountField.focus(); return; }
            update(function (draft) {
                draft.members.push({ id: uid(), name: name, amount: amount, paidAmount: 0 });
            });
        } else if (act === 'kind') {
            kind = target.getAttribute('data-kind');
            render();
        } else if (act === 'add-op') {
            var opNameField = document.getElementById('op-name');
            var opAmountField = document.getElementById('op-amount');
            var opName = opNameField ? opNameField.value.trim() : '';
            var opAmount = digits(opAmountField ? opAmountField.value : '');
            if (!opName || opAmount <= 0) {
                if (!opName && opNameField) opNameField.focus();
                else if (opAmountField) opAmountField.focus();
                return;
            }
            update(function (draft) {
                draft.ops.push({ id: uid(), name: opName, kind: kind, amount: opAmount, returned: false, day: today() });
            });
        } else if (act === 'toggle-op') {
            update(function (draft) {
                draft.ops.forEach(function (op) { if (op.id === id) op.returned = !op.returned; });
            });
        } else if (act === 'del-op') {
            update(function (draft) {
                draft.ops = draft.ops.filter(function (op) { return op.id !== id; });
            });
        } else if (act === 'reset') {
            if (target.getAttribute('data-armed') === '1') {
                state = { members: [], ops: [] };
                save();
                render();
            } else {
                target.setAttribute('data-armed', '1');
                target.textContent = 'متأكد؟ دوس تاني';
            }
        }
    });

    document.addEventListener('input', function (event) {
        var act = event.target.getAttribute && event.target.getAttribute('data-act');
        if (act === 'member-amount' || act === 'member-paid') {
            var id = event.target.getAttribute('data-id');
            var value = digits(event.target.value);
            state.members.forEach(function (member) {
                if (member.id !== id) return;
                if (act === 'member-amount') member.amount = value;
                else member.paidAmount = value;
            });
            save();
            focusId = event.target.id;
            render();
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter') return;
        if (event.target.id === 'member-name' || event.target.id === 'member-amount') {
            event.preventDefault();
            var addMember = document.querySelector('[data-act="add-member"]');
            if (addMember) addMember.click();
        } else if (event.target.id === 'op-amount' || event.target.id === 'op-name') {
            event.preventDefault();
            var addOp = document.querySelector('[data-act="add-op"]');
            if (addOp) addOp.click();
        }
    });

    window.addEventListener('hashchange', render);
    render();
})();
