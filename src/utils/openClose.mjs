const Filters = {
    bool: {
        All: true,
        Opened: true,
        Closed: false
    },
    filter: {
        All: "",
        Opened: "open=true",
        Closed: "open=false"
    }
}

//--------------------------------------------------------------------------------------------
function getOpenCloseSymbol(val) {
    //return (val ? "\u{1F513}" : "\u{1F512}")
    return (val ? `[-${getPastille(val)}]` : `[${getPastille(val)}-]`)
}

//--------------------------------------------------------------------------------------------
function getOpenCloseClass(val) {
    return (`is_open${val}`)
}


//---------------------------------------------------------------------------------
function getPastille(is_open) {
    return (is_open ? "\u{1F7E2}" : "\u{274C}")
}

//--------------------------------------------------------------------------------------------
function getOpenCloseParmBoolean(kind, selectValue) {
    console.log("getOpenCloseParmBoolean() <kind>", kind, selectValue)
    return (Filters.bool[selectValue])
}

//--------------------------------------------------------------------------------------------
function getOpenCloseQueryParms(kinds = ['project', 'swimlane', 'task']) {

    let queries = []
    for (let kind of kinds) {
        const selectValue = document.getElementById(`${kind}sOCSelect`).value
        console.log("getOpenCloseQueryParms() Filter", selectValue, Filters.filter, Filters.filter[selectValue])
        const parm = Filters.filter[selectValue]
        if (parm.length > 0) queries.push(`${kind}.${parm}`)
    }
    console.log("getOpenCloseQueryParms() queries", queries)
    let query = ""
    if (queries.length > 0) {
        query = "?" + queries.join("&")
    }
    console.log("getOpenCloseQueryParms() query", query)
    return (query)
}

//--------------------------------------------------------------------------------------------


export { getOpenCloseSymbol, getOpenCloseClass, getOpenCloseQueryParms, getOpenCloseParmBoolean, getPastille }