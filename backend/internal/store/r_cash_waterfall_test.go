package store

import "testing"

func TestHasExclusiveCashSource(t *testing.T) {
	t.Parallel()
	if hasExclusiveCashSource(0, 0) || hasExclusiveCashSource(5, 9) {
		t.Fatal("both or neither should be false")
	}
	if !hasExclusiveCashSource(5, 0) || !hasExclusiveCashSource(0, 9) {
		t.Fatal("exactly one source should be true")
	}
}

func TestSiblingLinkPlan(t *testing.T) {
	t.Parallel()
	root, children := siblingLinkPlan([]int64{10}, false)
	if root != 0 || children != nil {
		t.Fatalf("single: root=%v children=%v", root, children)
	}
	root, children = siblingLinkPlan([]int64{11, 12}, false)
	if root != 11 || len(children) != 1 || children[0] != 12 {
		t.Fatalf("first root: root=%v children=%v", root, children)
	}
	root, children = siblingLinkPlan([]int64{21, 22, 30}, true)
	if root != 30 || len(children) != 2 || children[0] != 21 || children[1] != 22 {
		t.Fatalf("last root: root=%v children=%v", root, children)
	}
}

func TestSplitAdvanceThenCash(t *testing.T) {
	t.Parallel()
	cases := []struct {
		amount, avail, wantAdv, wantCash float64
	}{
		{7000, 3000, 3000, 4000},
		{2000, 5000, 2000, 0},
		{5000, 0, 0, 5000},
		{1000, 1000, 1000, 0},
	}
	for _, tc := range cases {
		adv, cash := splitAdvanceThenCash(tc.amount, tc.avail)
		if adv != tc.wantAdv || cash != tc.wantCash {
			t.Fatalf("amount=%v avail=%v => adv=%v cash=%v want %v/%v",
				tc.amount, tc.avail, adv, cash, tc.wantAdv, tc.wantCash)
		}
	}
}
