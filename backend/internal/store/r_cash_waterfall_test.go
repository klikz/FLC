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

func TestAllocateAdvanceToUnpaid(t *testing.T) {
	t.Parallel()

	t.Run("exact_offset", func(t *testing.T) {
		t.Parallel()
		allocs, leftover := allocateAdvanceToUnpaid(5000, []unpaidCashSource{
			{Kind: "tracking", SourceID: 1, RemainingUSD: 5000, ZayavkaID: 10},
		}, false)
		if leftover != 0 || len(allocs) != 1 || allocs[0].AmountUSD != 5000 {
			t.Fatalf("exact: allocs=%v leftover=%v", allocs, leftover)
		}
	})

	t.Run("excess_leftover", func(t *testing.T) {
		t.Parallel()
		allocs, leftover := allocateAdvanceToUnpaid(8000, []unpaidCashSource{
			{Kind: "tracking", SourceID: 1, RemainingUSD: 5000, ZayavkaID: 10},
		}, false)
		if leftover != 3000 || len(allocs) != 1 || allocs[0].AmountUSD != 5000 {
			t.Fatalf("excess: allocs=%v leftover=%v", allocs, leftover)
		}
	})

	t.Run("partial_first_source", func(t *testing.T) {
		t.Parallel()
		allocs, leftover := allocateAdvanceToUnpaid(3000, []unpaidCashSource{
			{Kind: "tracking", SourceID: 1, RemainingUSD: 5000, ZayavkaID: 10},
			{Kind: "transfer", SourceID: 2, RemainingUSD: 4000, ZayavkaID: 20},
		}, false)
		if leftover != 0 || len(allocs) != 1 {
			t.Fatalf("partial: allocs=%v leftover=%v", allocs, leftover)
		}
		if allocs[0].SourceID != 1 || allocs[0].AmountUSD != 3000 || allocs[0].Kind != "tracking" {
			t.Fatalf("partial first: %+v", allocs[0])
		}
	})

	t.Run("fifo_multiple", func(t *testing.T) {
		t.Parallel()
		allocs, leftover := allocateAdvanceToUnpaid(7000, []unpaidCashSource{
			{Kind: "tracking", SourceID: 1, RemainingUSD: 5000, ZayavkaID: 10},
			{Kind: "transfer", SourceID: 2, RemainingUSD: 4000, ZayavkaID: 20},
		}, false)
		if leftover != 0 || len(allocs) != 2 {
			t.Fatalf("fifo: allocs=%v leftover=%v", allocs, leftover)
		}
		if allocs[0].AmountUSD != 5000 || allocs[1].AmountUSD != 2000 || allocs[1].SourceID != 2 {
			t.Fatalf("fifo amounts: %+v", allocs)
		}
	})

	t.Run("no_unpaid", func(t *testing.T) {
		t.Parallel()
		allocs, leftover := allocateAdvanceToUnpaid(5000, nil, false)
		if leftover != 5000 || len(allocs) != 0 {
			t.Fatalf("none: allocs=%v leftover=%v", allocs, leftover)
		}
	})

	t.Run("cny_fifo", func(t *testing.T) {
		t.Parallel()
		allocs, leftover := allocateAdvanceToUnpaid(7000, []unpaidCashSource{
			{Kind: "tracking", SourceID: 1, RemainingCNY: 5000, ZayavkaID: 10},
			{Kind: "transfer", SourceID: 2, RemainingCNY: 4000, ZayavkaID: 20},
		}, true)
		if leftover != 0 || len(allocs) != 2 {
			t.Fatalf("cny fifo: allocs=%v leftover=%v", allocs, leftover)
		}
		if allocs[0].AmountCNY != 5000 || allocs[1].AmountCNY != 2000 || allocs[0].AmountUSD != 0 {
			t.Fatalf("cny amounts: %+v", allocs)
		}
	})
}

func TestAllocateSettleToReceivers(t *testing.T) {
	t.Parallel()
	unpaid := []unpaidReceiver{
		{ReceiverID: 1, ZayavkaID: 10, RemainingUSD: 50, RemainingCNY: 0},
		{ReceiverID: 2, ZayavkaID: 11, RemainingUSD: 50, RemainingCNY: 80},
	}
	allocs := allocateSettleToReceivers(80, unpaid, false)
	if len(allocs) != 2 {
		t.Fatalf("len=%d", len(allocs))
	}
	if allocs[0].SourceID != 1 || allocs[0].AmountUSD != 50 {
		t.Fatalf("first=%+v", allocs[0])
	}
	if allocs[1].SourceID != 2 || allocs[1].AmountUSD != 30 || allocs[1].AmountCNY != 0 {
		t.Fatalf("second=%+v", allocs[1])
	}
	cnyAllocs := allocateSettleToReceivers(80, unpaid, true)
	if len(cnyAllocs) != 1 || cnyAllocs[0].SourceID != 2 || cnyAllocs[0].AmountCNY != 80 {
		t.Fatalf("cny=%+v", cnyAllocs)
	}
}
